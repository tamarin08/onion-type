import { spawnSync } from "node:child_process";
import { mkdirSync, copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CSC_IDENTITY_AUTO_DISCOVERY: "false", DATABASE_URL: process.env.DATABASE_URL || "postgresql://build@127.0.0.1:1/onion" };
function run(entry, args = []) {
  const result = spawnSync(process.execPath, [entry, ...args], { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run("node_modules/next/dist/bin/next", ["build"]);
run("scripts/make-desktop-icon.cjs");
const directoryOnly = process.argv.includes("--dir");
const platform = process.platform === "darwin" ? "--mac" : process.platform === "linux" ? "--linux" : "--win";
run("node_modules/electron-builder/cli.js", [platform, ...(directoryOnly ? ["--dir"] : []), "--" + process.arch, "--publish", "never", "--config", "electron-builder.config.cjs"]);
if (process.platform === "win32" && !directoryOnly) {
  mkdirSync("public/downloads", { recursive: true });
  copyFileSync("release/Onion-Type-Setup.exe", "public/downloads/Onion-Type-Setup.exe");
}
console.log("Desktop packages ready in release/");
