#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const webDir = path.join(rootDir, "moodboard_2026");

function run(cmd, args, cwd = rootDir) {
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
}

function hasCommand(name) {
  try {
    execFileSync("bash", ["-lc", `command -v ${name}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function main() {
  const args = new Set(process.argv.slice(2));
  const installBrowsers = args.has("--install-browsers");
  const skipInstall = args.has("--skip-install");

  if (!hasCommand("pnpm")) {
    throw new Error("pnpm is required. Install pnpm first, then rerun `pnpm run bootstrap`.");
  }

  if (!skipInstall) {
    run("pnpm", ["install"], rootDir);
    run("pnpm", ["install"], webDir);
  }

  if (installBrowsers) {
    run("pnpm", ["exec", "playwright", "install", "chromium"], rootDir);
  }
}

main();
