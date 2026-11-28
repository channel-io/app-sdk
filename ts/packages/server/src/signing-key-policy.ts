import { createHash } from "node:crypto";
import { isRotationSigningKey } from "./signing-key.js";

export interface SigningKeyPolicy {
  appId: string;
  activeKeyId: string;
  retiringKeyId?: string;
  retiringExpiresAt?: string;
}

export type SigningKeyPolicyLoader = () => Promise<SigningKeyPolicy>;

export interface ManagedSigningKeyRotation {
  candidateKey?: string;
  loadPolicy: SigningKeyPolicyLoader;
}

export function createSigningKeyPolicyLoader(options: {
  appStoreUrl: string;
  getAppAccessToken: (signal: AbortSignal) => Promise<string>;
}): SigningKeyPolicyLoader {
  const endpoint = new URL("/public/v1/signing-key-policy", options.appStoreUrl);
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password) {
    throw new Error("Signing Key policy requires an HTTPS App Store endpoint");
  }
  return async () => {
    const signal = AbortSignal.timeout(5_000);
    const token = await new Promise<string>((resolve, reject) => {
      const onAbort = () => {
        const reason: unknown = signal.reason;
        reject(
          reason instanceof Error ? reason : new Error("Signing Key policy token lookup timed out")
        );
      };
      signal.addEventListener("abort", onAbort, { once: true });
      void Promise.resolve()
        .then(() => {
          signal.throwIfAborted();
          return options.getAppAccessToken(signal);
        })
        .then(resolve, reject)
        .finally(() => signal.removeEventListener("abort", onAbort));
    });
    const response = await fetch(endpoint, {
      headers: { authorization: `Bearer ${token}`, "cache-control": "no-store" },
      redirect: "error",
      signal,
    });
    if (!response.ok) throw new Error("Signing Key policy lookup failed");
    return (await response.json()) as SigningKeyPolicy;
  };
}

export async function verifyManagedSigningKey(
  appId: string | undefined,
  primaryKey: string,
  rotation: ManagedSigningKeyRotation,
  verify: (key: string) => boolean
): Promise<boolean> {
  // Verify with local material first so unsigned traffic cannot trigger an App Store lookup.
  if (!appId || !isRotationSigningKey(primaryKey)) return false;
  const key = verify(primaryKey)
    ? primaryKey
    : isRotationSigningKey(rotation.candidateKey) && verify(rotation.candidateKey)
      ? rotation.candidateKey
      : undefined;
  if (!key) return false;

  const policy = await rotation.loadPolicy();
  if (policy.appId !== appId || !/^[0-9a-f]{32}$/.test(policy.activeKeyId)) return false;
  const keyId = createHash("sha256").update(key.toLowerCase()).digest("hex").slice(0, 32);
  return (
    keyId === policy.activeKeyId ||
    (keyId === policy.retiringKeyId &&
      typeof policy.retiringExpiresAt === "string" &&
      Date.now() < Date.parse(policy.retiringExpiresAt))
  );
}
