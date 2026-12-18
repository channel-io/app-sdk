import { createHmac, timingSafeEqual } from "node:crypto";

/** A second, 32-byte hex verification key accepted until expiresAt. */
export interface SigningKeyOverlap {
  key: string;
  expiresAt: Date;
}

export function activeOverlapKey(overlap: SigningKeyOverlap | undefined): string | undefined {
  if (!overlap || !(overlap.expiresAt instanceof Date) || !isRotationSigningKey(overlap.key)) {
    return undefined;
  }
  return Date.now() < overlap.expiresAt.getTime() ? overlap.key : undefined;
}

export function isRotationSigningKey(key: unknown): key is string {
  return typeof key === "string" && /^[0-9a-f]{64}$/i.test(key);
}

export function signingKeyDigest(key: string, body: Uint8Array): Buffer | undefined {
  // Node's hex decoder silently truncates malformed input, even to an empty key.
  if (!key || key.length % 2 !== 0 || /[^0-9a-f]/i.test(key)) return undefined;
  return createHmac("sha256", Buffer.from(key, "hex")).update(body).digest();
}

export function verifyBase64Signature(
  signature: string,
  key: string,
  payload: Uint8Array
): boolean {
  try {
    const expected = signingKeyDigest(key, payload);
    if (!expected) return false;
    const actual = Buffer.from(signature.trim(), "base64");
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
