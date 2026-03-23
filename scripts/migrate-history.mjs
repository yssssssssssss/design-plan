#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureDir, readJson, writeJson } from "./lib/design-plan-utils.mjs";
import { exportThemeTokensForRun } from "./lib/theme-token-export.mjs";
import { updateHistoryIndex } from "./lib/history-index.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const moodboardDir = path.join(rootDir, "moodboard_2026");

function usage(code = 0) {
  console.log("Usage: node scripts/migrate-history.mjs [--run-id <id>] [--dry-run]");
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  const args = { runId: "", dryRun: false };
  for (let i = 0; i < rest.length; i++) {
    const item = rest[i];
    if (item === "--run-id") args.runId = String(rest[++i] || "");
    else if (item === "--dry-run") args.dryRun = true;
    else if (item === "--help" || item === "-h") usage(0);
  }
  return args;
}

function copyDir(src, dst) {
  ensureDir(dst);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(srcPath, dstPath);
    else fs.copyFileSync(srcPath, dstPath);
  }
}

function syncRun(runId, dryRun = false) {
  const historyDir = path.join(rootDir, "history", runId);
  if (!fs.existsSync(historyDir)) throw new Error(`history run missing: ${runId}`);

  const publicHistory = path.join(moodboardDir, "client", "public", "history", runId);
  const requiredFiles = ["results.json", "skipped.json", "meta.json", "brief.json", "analysis-preflight.json", "typography-art.json", "strategy-visuals.json"];
  if (!dryRun) ensureDir(publicHistory);

  for (const name of requiredFiles) {
    const src = path.join(historyDir, name);
    if (!fs.existsSync(src)) continue;
    if (!dryRun) fs.copyFileSync(src, path.join(publicHistory, name));
  }

  const screenshotsDir = path.join(historyDir, "screenshots");
  if (fs.existsSync(screenshotsDir) && !dryRun) {
    copyDir(screenshotsDir, path.join(publicHistory, "screenshots"));
  }

  const strategyDir = path.join(historyDir, "strategy-visuals");
  if (fs.existsSync(strategyDir) && !dryRun) {
    copyDir(strategyDir, path.join(publicHistory, "strategy-visuals"));
  }

  if (!dryRun) {
    exportThemeTokensForRun({ historyDir, runId, publicDirs: [publicHistory] });
  }

  return {
    runId,
    meta: readJson(path.join(historyDir, "meta.json"), {}),
    publicHistory,
  };
}

function main() {
  const args = parseArgs(process.argv);
  const historyRoot = path.join(rootDir, "history");
  if (!fs.existsSync(historyRoot)) throw new Error("history/ missing");

  const runIds = args.runId
    ? [args.runId]
    : fs.readdirSync(historyRoot).filter((name) => fs.statSync(path.join(historyRoot, name)).isDirectory()).sort();

  const migrated = runIds.map((runId) => syncRun(runId, args.dryRun));
  if (!args.dryRun) {
    const runs = updateHistoryIndex({ skillDir: rootDir, moodboardDir });
    const latestRun = runs[0];
    if (latestRun) {
      writeJson(path.join(moodboardDir, "client", "public", "design-plan", "latest.json"), {
        runId: latestRun.runId,
        updatedAt: latestRun.updatedAt,
      });
    }
  }

  console.log(JSON.stringify({ dryRun: args.dryRun, migrated: migrated.map((item) => item.runId) }, null, 2));
}

main();
