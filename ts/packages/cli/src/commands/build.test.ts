import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCommand } from "./build.js";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true })));
});

async function createProject() {
  const root = await mkdtemp(join(tmpdir(), "channel-app-build-"));
  temporaryDirectories.push(root);
  return root;
}

async function createPackage(directory: string, dependencies?: Record<string, string>) {
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({
      name: "local-build-fixture",
      scripts: { build: "node build.cjs" },
      dependencies,
    })
  );
  await writeFile(
    join(directory, "build.cjs"),
    'require("node:fs").writeFileSync("built.txt", "built");\n'
  );
}

async function runBuild(root: string) {
  vi.spyOn(process, "cwd").mockReturnValue(root);
  await buildCommand.parseAsync([], { from: "user" });
}

describe("channel-app build", () => {
  it.each(["apps/server", "apps/wam", "server", "wam"])(
    "builds a lone %s package",
    { timeout: 20_000 },
    async (dir) => {
      const root = await createProject();
      const target = join(root, dir);
      await createPackage(target);

      await runBuild(root);

      expect(await readFile(join(target, "built.txt"), "utf8")).toBe("built");
    }
  );

  it(
    "still builds both packages in a generated workspace layout",
    { timeout: 20_000 },
    async () => {
      const root = await createProject();
      const server = join(root, "apps/server");
      const wam = join(root, "apps/wam");
      await createPackage(server);
      await createPackage(wam);

      await runBuild(root);

      expect(await readFile(join(server, "built.txt"), "utf8")).toBe("built");
      expect(await readFile(join(wam, "built.txt"), "utf8")).toBe("built");
    }
  );

  it(
    "keeps recognizing a standalone package defined at the root",
    { timeout: 20_000 },
    async () => {
      const root = await createProject();
      // Package discovery only reads the manifest, so use a local stand-in for React.
      await createPackage(root, { react: "link:./local-react" });
      await mkdir(join(root, "local-react"));
      await writeFile(join(root, "local-react/package.json"), '{"name":"react","version":"0.0.0"}');

      await runBuild(root);

      expect(await readFile(join(root, "built.txt"), "utf8")).toBe("built");
    }
  );
});
