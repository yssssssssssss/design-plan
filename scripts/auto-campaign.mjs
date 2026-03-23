#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getRuntimeConfig } from "./lib/runtime-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, "..");
const moodboardDir = path.join(skillDir, "moodboard_2026");

const SITE_IDS = ["huaban", "google_images", "pinterest", "zcool"];
const MAX_ATTEMPTS = 4;
const MIN_SCREENSHOT_BYTES = 45 * 1024;

function usage(code = 0) {
  console.log(`Usage:\n  node skills/design-plan/scripts/auto-campaign.mjs "<query>" [--n 3] [--max-attempts 4] [--driver-mode auto|playwright|cdp|agent] [--cdp http://127.0.0.1:18800] [--no-index]\n\nWhat it does:\n  1) Build/publish a moodboard run\n  2) Verify each target site has search-1/2/3 screenshots\n  3) Retry automatically if incomplete\n  4) Prefer standalone Playwright first, then CDP, then agent-browser on driver-level failure\n  5) Update campaign_index.json when query maps to a known campaign node`);
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  if (rest[0] === "--help" || rest[0] === "-h") usage(0);
  const runtime = getRuntimeConfig(skillDir);
  const args = {
    query: rest[0],
    n: 3,
    maxAttempts: MAX_ATTEMPTS,
    updateIndex: true,
    driverMode: "auto",
    cdp: runtime.browser.cdpUrl || "http://127.0.0.1:18800",
  };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--n") args.n = Number(rest[++i]);
    else if (a === "--max-attempts") args.maxAttempts = Number(rest[++i]);
    else if (a === "--driver-mode") args.driverMode = String(rest[++i]);
    else if (a === "--cdp") args.cdp = String(rest[++i]);
    else if (a === "--no-index") args.updateIndex = false;
    else if (a === "--help" || a === "-h") usage(0);
  }
  if (!args.query) usage(1);
  if (!Number.isFinite(args.n) || args.n <= 0) throw new Error("--n must be a positive number");
  if (!Number.isFinite(args.maxAttempts) || args.maxAttempts <= 0) throw new Error("--max-attempts must be a positive number");
  if (!["auto", "playwright", "cdp", "agent"].includes(args.driverMode)) throw new Error("--driver-mode must be auto, playwright, cdp, or agent");
  return args;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf8");
}

function detectNodeName(query) {
  const q = String(query || "");
  if (q.includes("年货")) return "年货节";
  if (q.includes("开工")) return "开工季";
  if (q.includes("情人")) return "情人节";
  if (q.includes("3.8") || q.includes("38节") || q.includes("三八节") || q.includes("女神节") || q.includes("妇女节")) return "3.8节";
  if (q.includes("出游")) return "出游季";
  if (q.includes("放价")) return "放价季";
  if (q.includes("618")) return "618";
  if (q.includes("清凉")) return "清凉季";
  return q;
}

function nodeKey(name) {
  const map = {
    "年货节": "nianhuojie",
    "开工季": "kaigongji",
    "情人节": "qingrenjie",
    "3.8节": "sanbajie",
    "出游季": "chuyouji",
    "放价季": "fangjiaji",
    "618": "618",
    "清凉季": "qingliangji",
  };
  return map[name] || null;
}

function listHistoryDirs() {
  const p = path.join(skillDir, "history");
  return fs.existsSync(p) ? fs.readdirSync(p).sort() : [];
}

function probeCdp(cdpUrl) {
  try {
    execFileSync("curl", ["-sf", `${String(cdpUrl).replace(/\/$/, "")}/json/version`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function isDriverLevelFailure(error) {
  const msg = String(error?.message || error || "");
  return [
    "connectOverCDP",
    "ECONNREFUSED",
    "ECONNRESET",
    "Target closed",
    "browserType.connectOverCDP",
    "No new history run directory was created",
    "ERR_CONNECTION_REFUSED",
    "Could not connect",
    "Executable doesn't exist",
    "browserType.launch",
    "Failed to launch",
  ].some((token) => msg.includes(token));
}

function runBuild(query, n, siteIds = SITE_IDS, options = {}) {
  const before = new Set(listHistoryDirs());
  const args = [path.join(skillDir, "scripts", "build-moodboard.mjs"), query, "--n", String(n)];
  if (options.driver) args.push("--driver", options.driver);
  if (options.driver === "cdp" && options.cdp) args.push("--cdp", options.cdp);
  if (siteIds?.length) args.push("--sites", siteIds.join(","));
  execFileSync("node", args, { stdio: "inherit" });
  const after = listHistoryDirs();
  const created = after.filter((x) => !before.has(x));
  if (!created.length) throw new Error("No new history run directory was created");
  return created[created.length - 1];
}

function readSkippedMap(runId) {
  const skippedPath = path.join(skillDir, "history", runId, "skipped.csv");
  const out = new Map();
  if (!fs.existsSync(skippedPath)) return out;
  const lines = fs.readFileSync(skippedPath, "utf8").split(/\r?\n/).filter(Boolean);
  for (const line of lines.slice(1)) {
    const firstComma = line.indexOf(",");
    const lastComma = line.lastIndexOf(",");
    if (firstComma === -1 || lastComma === -1 || lastComma <= firstComma) continue;
    const site = line.slice(0, firstComma).trim();
    const reason = line.slice(lastComma + 1).trim();
    if (site) out.set(site, reason || "skipped");
  }
  return out;
}

function screenshotStatus(runId) {
  const shotsDir = path.join(skillDir, "history", runId, "screenshots");
  const skippedMap = readSkippedMap(runId);
  const status = {};

  for (const siteId of SITE_IDS) {
    const files = [1, 2, 3].map((i) => path.join(shotsDir, `${siteId}.search-${i}.png`));
    const entries = files.map((filePath) => {
      if (!fs.existsSync(filePath)) return { ok: false, reason: "missing", bytes: 0 };
      const bytes = fs.statSync(filePath).size;
      if (bytes < MIN_SCREENSHOT_BYTES) return { ok: false, reason: `tiny:${bytes}`, bytes };
      return { ok: true, reason: "ok", bytes };
    });

    const skippedReason = skippedMap.get(siteId) || skippedMap.get({
      huaban: "花瓣网 (Huaban)",
      google_images: "Google Images",
      pinterest: "Pinterest",
      zcool: "站酷 (ZCOOL)",
    }[siteId] || "");

    status[siteId] = {
      shots: entries,
      skippedReason: skippedReason || "",
    };
  }
  return status;
}

function isComplete(status) {
  return SITE_IDS.every((siteId) => !status[siteId].skippedReason && status[siteId].shots.every((shot) => shot.ok));
}

function scoreStatus(status) {
  return SITE_IDS.reduce((sum, siteId) => {
    const site = status[siteId];
    if (site.skippedReason) return sum;
    return sum + site.shots.filter((shot) => shot.ok).length;
  }, 0);
}

function summarizeStatus(status) {
  return SITE_IDS.map((siteId) => {
    const s = status[siteId];
    const bits = s.shots.map((shot) => (shot.ok ? "1" : "0")).join("");
    const suffix = s.skippedReason ? `!${s.skippedReason}` : "";
    return `${siteId}:${bits}${suffix}`;
  }).join(" ");
}

function missingSites(status) {
  return SITE_IDS.filter((siteId) => status[siteId].skippedReason || status[siteId].shots.some((shot) => !shot.ok));
}

function updateCampaignIndex(query, runId) {
  const name = detectNodeName(query);
  const key = nodeKey(name);
  if (!key) return false;

  const p = path.join(moodboardDir, "client", "public", "design-plan", "campaign_index.json");
  const data = fs.existsSync(p)
    ? readJson(p)
    : { title: "节日营销集合页", generatedAt: new Date().toISOString(), nodes: [] };

  const queryText = `${name} 海报`;
  const nodes = Array.isArray(data.nodes) ? data.nodes.slice() : [];
  const idx = nodes.findIndex((n) => n.key === key || n.name === name);
  const node = { key, name, runId, query: queryText };
  if (idx >= 0) nodes[idx] = node;
  else nodes.push(node);

  const order = ["nianhuojie", "kaigongji", "qingrenjie", "sanbajie", "chuyouji", "fangjiaji", "618", "qingliangji"];
  nodes.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));

  writeJson(p, {
    title: data.title || "节日营销集合页",
    generatedAt: new Date().toISOString(),
    nodes,
  });
  return true;
}

function printRunSummary(runId, status, attempt, maxAttempts) {
  console.log(`\n[auto-campaign] Attempt ${attempt}/${maxAttempts} => ${runId}`);
  console.log(`[auto-campaign] Screenshot health: ${summarizeStatus(status)}`);
  console.log(`[auto-campaign] Score: ${scoreStatus(status)}/12 (threshold: file exists + >= ${MIN_SCREENSHOT_BYTES} bytes + not skipped)`);
}

async function main() {
  const args = parseArgs(process.argv);
  let best = null;
  let targetSites = SITE_IDS.slice();

  const cdpAvailable = probeCdp(args.cdp);
  const driverFallbackOrder = args.driverMode === "auto" ? ["playwright", ...(cdpAvailable ? ["cdp"] : []), "agent"] : [args.driverMode];
  let activeDriver = driverFallbackOrder[0];
  console.log(`[auto-campaign] Driver mode: ${args.driverMode}`);
  console.log(`[auto-campaign] CDP probe (${args.cdp}): ${cdpAvailable ? 'available' : 'unavailable'}`);
  console.log(`[auto-campaign] Selected driver: ${activeDriver}`);

  for (let attempt = 1; attempt <= args.maxAttempts; attempt++) {
    let runId;
    try {
      runId = runBuild(args.query, args.n, targetSites, { driver: activeDriver, cdp: args.cdp });
    } catch (error) {
      if (!(args.driverMode === "auto" && isDriverLevelFailure(error))) throw error;
      const currentIndex = driverFallbackOrder.indexOf(activeDriver);
      const nextDriver = driverFallbackOrder[currentIndex + 1];
      if (!nextDriver) throw error;
      console.warn(`[auto-campaign] Driver ${activeDriver} failed at driver level, falling back to ${nextDriver}: ${String(error?.message || error)}`);
      activeDriver = nextDriver;
      runId = runBuild(args.query, args.n, targetSites, { driver: activeDriver, cdp: args.cdp });
    }

    const status = screenshotStatus(runId);
    printRunSummary(runId, status, attempt, args.maxAttempts, activeDriver);

    const current = { runId, status, score: scoreStatus(status), driver: activeDriver };
    if (!best || current.score > best.score) best = current;

    if (isComplete(status)) {
      if (args.updateIndex) updateCampaignIndex(args.query, runId);
      console.log(`\n[auto-campaign] Success. Final run: ${runId}`);
      console.log(`[auto-campaign] Final driver used: ${activeDriver}`);
      return;
    }

    targetSites = missingSites(status);
    console.log(`[auto-campaign] Retrying only missing/incomplete sites: ${targetSites.join(', ') || '(none)'}`);
    if (!targetSites.length) break;
  }

  if (!best) throw new Error('No run produced');

  if (args.updateIndex) updateCampaignIndex(args.query, best.runId);
  console.log(`\n[auto-campaign] Incomplete after ${args.maxAttempts} attempts.`);
  console.log(`[auto-campaign] Best run kept: ${best.runId}`);
  console.log(`[auto-campaign] Best completeness: ${summarizeStatus(best.status)}`);
  console.log(`[auto-campaign] Best driver used: ${best.driver}`);
  process.exitCode = 2;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
