#!/usr/bin/env node
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getRuntimeConfig } from "./lib/runtime-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, "..");

function usage(code = 0) {
  console.log(
    `Usage: node scripts/run.mjs "<query>" [--driver playwright|agent|cdp|user|chrome-relay] [--n 3] [--sites a,b,c] [--out out/results.csv] [--skipped out/skipped.csv] [--screenshots out/screenshots] [--cdp http://127.0.0.1:18800] [--headed]`
  );
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  if (rest[0] === "--help" || rest[0] === "-h") usage(0);
  const runtime = getRuntimeConfig(baseDir);
  const args = {
    query: rest[0],
    driver: runtime.browser.defaultDriver || "playwright",
    n: 3,
    sites: null,
    out: "out/results.csv",
    skipped: "out/skipped.csv",
    screenshots: "out/screenshots",
    cdp: runtime.browser.cdpUrl || "http://127.0.0.1:18800",
    interactive: false,
    pkill: true,
    headed: false,
  };

  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--driver") args.driver = String(rest[++i]);
    else if (a === "--n") args.n = Number(rest[++i]);
    else if (a === "--sites") args.sites = String(rest[++i]);
    else if (a === "--out") args.out = String(rest[++i]);
    else if (a === "--skipped") args.skipped = String(rest[++i]);
    else if (a === "--screenshots") args.screenshots = String(rest[++i]);
    else if (a === "--cdp") args.cdp = String(rest[++i]);
    else if (a === "--interactive") args.interactive = true;
    else if (a === "--no-pkill") args.pkill = false;
    else if (a === "--headed") args.headed = true;
    else if (a === "--help" || a === "-h") usage(0);
  }

  return args;
}

function execNode(scriptName, args) {
  execFileSync("node", [path.join(baseDir, "scripts", scriptName), ...args], { stdio: "inherit" });
}

function maybePush(list, flag, value) {
  if (value !== null && value !== undefined && value !== "") list.push(flag, String(value));
}

function main() {
  const args = parseArgs(process.argv);
  const common = [args.query];
  maybePush(common, "--sites", args.sites);
  maybePush(common, "--out", args.out);
  maybePush(common, "--skipped", args.skipped);
  maybePush(common, "--screenshots", args.screenshots);

  switch (args.driver) {
    case "playwright": {
      const next = [...common];
      if (args.headed) next.push("--headed");
      execNode("scrape-playwright-screenshot.mjs", next);
      return;
    }
    case "agent": {
      const next = [args.query, "--n", String(args.n)];
      maybePush(next, "--sites", args.sites);
      maybePush(next, "--out", args.out);
      maybePush(next, "--skipped", args.skipped);
      maybePush(next, "--screenshots", args.screenshots);
      if (args.interactive) next.push("--interactive");
      if (!args.pkill) next.push("--no-pkill");
      execNode("scrape-agent-browser.mjs", next);
      return;
    }
    case "cdp": {
      const next = [...common, "--cdp", args.cdp];
      execNode("scrape-cdp-screenshot.mjs", next);
      return;
    }
    case "user":
    case "chrome-relay": {
      const next = [...common, "--profile", args.driver];
      execNode("scrape-openclaw-browser.mjs", next);
      return;
    }
    default:
      throw new Error(`Unsupported --driver value: ${args.driver}`);
  }
}

main();
