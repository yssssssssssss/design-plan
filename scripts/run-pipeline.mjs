#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getRuntimeConfig } from "./lib/runtime-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function usage(code = 0) {
  console.log(`Usage: node scripts/run-pipeline.mjs "<query>" [--driver playwright|agent|cdp|user|chrome-relay] [--cdp http://127.0.0.1:18800] [--n 3] [--sites a,b,c]`);
  process.exit(code);
}

function main() {
  const rest = process.argv.slice(2);
  if (!rest.length) usage(1);
  const runtime = getRuntimeConfig(rootDir);
  const args = [path.join(rootDir, "scripts", "build-moodboard.mjs"), rest[0], "--driver", runtime.browser.defaultDriver || "playwright"];
  for (let i = 1; i < rest.length; i++) {
    const item = rest[i];
    args.push(item);
    if (["--driver", "--cdp", "--n", "--sites"].includes(item)) {
      args.push(rest[++i]);
    }
  }
  execFileSync("node", args, { cwd: rootDir, stdio: "inherit" });
}

main();
