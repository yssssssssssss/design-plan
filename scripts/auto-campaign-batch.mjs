#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, "..");

function usage(code = 0) {
  console.log(`Usage:\n  node skills/design-plan/scripts/auto-campaign-batch.mjs "<query1>" "<query2>" ... [--n 3] [--max-attempts 4] [--no-index]\n\nWhat it does:\n  1) Runs queries sequentially\n  2) For each query, calls auto-campaign.mjs\n  3) Each query gets auto-retry + screenshot completeness checks\n  4) Campaign index updates automatically unless --no-index is passed`);
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  if (rest[0] === "--help" || rest[0] === "-h") usage(0);

  const args = { queries: [], n: 3, maxAttempts: 4, updateIndex: true };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--n") args.n = Number(rest[++i]);
    else if (a === "--max-attempts") args.maxAttempts = Number(rest[++i]);
    else if (a === "--no-index") args.updateIndex = false;
    else if (a === "--help" || a === "-h") usage(0);
    else args.queries.push(a);
  }

  if (!args.queries.length) throw new Error("At least one query is required");
  if (!Number.isFinite(args.n) || args.n <= 0) throw new Error("--n must be a positive number");
  if (!Number.isFinite(args.maxAttempts) || args.maxAttempts <= 0) throw new Error("--max-attempts must be a positive number");
  return args;
}

function runOne(query, { n, maxAttempts, updateIndex }) {
  const script = path.join(skillDir, "scripts", "auto-campaign.mjs");
  const cmd = [script, query, "--n", String(n), "--max-attempts", String(maxAttempts)];
  if (!updateIndex) cmd.push("--no-index");

  try {
    execFileSync("node", cmd, { stdio: "inherit" });
    return { query, ok: true };
  } catch (e) {
    return { query, ok: false, status: e?.status ?? 1 };
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const results = [];

  console.log(`[auto-campaign-batch] Running ${args.queries.length} queries sequentially...`);

  for (let i = 0; i < args.queries.length; i++) {
    const query = args.queries[i];
    console.log(`\n[auto-campaign-batch] (${i + 1}/${args.queries.length}) ${query}`);
    const res = runOne(query, args);
    results.push(res);
  }

  const okCount = results.filter((r) => r.ok).length;
  const failCount = results.length - okCount;

  console.log(`\n[auto-campaign-batch] Done.`);
  console.log(`[auto-campaign-batch] Success: ${okCount}`);
  console.log(`[auto-campaign-batch] Failed: ${failCount}`);

  for (const r of results) {
    console.log(`- ${r.ok ? "OK" : "FAIL"}: ${r.query}`);
  }

  if (failCount > 0) process.exitCode = 2;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
