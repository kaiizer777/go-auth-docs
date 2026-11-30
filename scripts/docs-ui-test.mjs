import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Portable docs-ui test runner: compiles the dependency-free helpers into a
// fresh os.tmpdir() sandbox, then runs them under node:test. No %TEMP% or
// shell-specific expansion, so `npm test` works on Windows/macOS/Linux.
const root = process.cwd();
const outDir = mkdtempSync(path.join(tmpdir(), "docs-ui-test-"));
const tsc = path.join(root, "node_modules", "typescript", "bin", "tsc");

execFileSync(
  process.execPath,
  [
    tsc,
    "src/lib/docs-ui.ts",
    "src/lib/docs-ui.test.ts",
    "--outDir",
    outDir,
    "--module",
    "commonjs",
    "--target",
    "es2022",
    "--strict",
    "--skipLibCheck",
    "--esModuleInterop",
  ],
  { stdio: "inherit" },
);
execFileSync(process.execPath, ["--test", path.join(outDir, "docs-ui.test.js")], {
  stdio: "inherit",
});
