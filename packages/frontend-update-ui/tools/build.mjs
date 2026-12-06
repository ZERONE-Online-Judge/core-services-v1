import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const tsc = require.resolve("typescript/bin/tsc");
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
execFileSync(process.execPath, [tsc, "-p", "tsconfig.json"], {
  stdio: "inherit",
});
execFileSync(
  process.execPath,
  [
    tsc,
    "-p",
    "tsconfig.json",
    "--module",
    "CommonJS",
    "--moduleResolution",
    "Node",
    "--ignoreDeprecations",
    "6.0",
    "--outDir",
    "dist/cjs",
  ],
  { stdio: "inherit" },
);
mkdirSync("dist/cjs", { recursive: true });
writeFileSync("dist/cjs/package.json", '{"type":"commonjs"}\n');

// Public package file modes are deterministic even in private deployment shells.
const { readdirSync, chmodSync } = await import('node:fs');
const { join } = await import('node:path');
const { fileURLToPath } = await import('node:url');
function publicModes(directory) {
  chmodSync(directory, 0o755);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) publicModes(path);
    else if (entry.isFile()) chmodSync(path, 0o644);
  }
}
for (const directory of ['../src', '../dist'])
  publicModes(fileURLToPath(new URL(directory, import.meta.url)));
chmodSync(new URL('../package.json', import.meta.url), 0o644);
