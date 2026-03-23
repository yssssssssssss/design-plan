#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getImageApiConfig, getRuntimeConfig, resolveAnalysisModelConfig } from "./lib/runtime-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const webDir = path.join(rootDir, "moodboard_2026");

function fail(message) {
  console.error(`[check] ERROR ${message}`);
  process.exit(1);
}

function run(cmd, args, cwd = rootDir) {
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
}

function commandExists(name) {
  try {
    execFileSync("bash", ["-lc", `command -v ${name}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function validateNodeVersion() {
  const version = process.versions.node.split(".").map(Number);
  const [major, minor, patch] = version;
  const okay =
    major > 20 ||
    (major === 20 && (minor > 18 || (minor === 18 && patch >= 1)));
  if (!okay) fail(`Node ${process.versions.node} is unsupported. Require >= 20.18.1.`);
}

function checkConfigMode() {
  const analysis = resolveAnalysisModelConfig(rootDir);
  const image = getImageApiConfig(rootDir);
  if (!image.GEMINI_API_KEY && !image.JIMENG_API_KEY) {
    fail("Image API keys missing. Set VITE_GEMINI_API_KEY and/or VITE_JIMENG_API_KEY in env.local or .env.local.");
  }
  console.log(`[check] analysis provider=${analysis.providerName} source=${analysis.source} model=${analysis.modelId}`);
  console.log(`[check] image config gemini=${Boolean(image.GEMINI_API_KEY)} jimeng=${Boolean(image.JIMENG_API_KEY)}`);
}

function checkInstallMode() {
  validateNodeVersion();
  if (!commandExists("pnpm")) fail("pnpm not found");
  run("pnpm", ["run", "check"], webDir);
  run("pnpm", ["run", "build"], webDir);
}

function checkBrowserMode() {
  const runtime = getRuntimeConfig(rootDir);
  const chromeApps = [
    "/Applications/Google Chrome.app",
    "/Applications/Google Chrome Dev.app",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  const hasChrome = chromeApps.some((candidate) => fs.existsSync(candidate));
  const hasAgentBrowser = commandExists("agent-browser");
  const hasOpenClaw = commandExists("openclaw");
  if (!hasChrome && !hasAgentBrowser && !hasOpenClaw) {
    fail("No supported browser capability found (Playwright system Chrome, agent-browser, or openclaw browser).");
  }
  console.log(`[check] browser default=${runtime.browser.defaultDriver} chrome=${hasChrome} agent-browser=${hasAgentBrowser} openclaw=${hasOpenClaw}`);
}

function checkMigrationMode() {
  const historyDir = path.join(rootDir, "history");
  const publicHistoryDir = path.join(webDir, "client", "public", "history");
  if (!fs.existsSync(historyDir)) fail("history/ missing");
  if (!fs.existsSync(publicHistoryDir)) fail("moodboard_2026/client/public/history/ missing");
  if (!fs.existsSync(path.join(rootDir, "scripts", "migrate-history.mjs"))) fail("scripts/migrate-history.mjs missing");
  run("node", ["scripts/migrate-history.mjs", "--dry-run"], rootDir);
  console.log("[check] history roots present");
}

function checkPipelineMode() {
  checkConfigMode();
  checkBrowserMode();
  if (!fs.existsSync(path.join(rootDir, "scripts", "build-moodboard.mjs"))) fail("build-moodboard.mjs missing");
  console.log("[check] pipeline entrypoints present");
}

function checkAcceptanceMode() {
  checkConfigMode();
  checkBrowserMode();
  checkMigrationMode();
  checkInstallMode();
  const latestPath = path.join(webDir, "client", "public", "design-plan", "latest.json");
  const runsPath = path.join(webDir, "client", "public", "design-plan", "runs.json");
  if (!fs.existsSync(latestPath)) fail("latest.json missing");
  if (!fs.existsSync(runsPath)) fail("runs.json missing");
  const latest = JSON.parse(fs.readFileSync(latestPath, "utf8"));
  if (!latest?.runId) fail("latest.json missing runId");
  const required = ["brief.json", "meta.json", "results.json", "skipped.json", "typography-art.json", "strategy-visuals.json"];
  for (const name of required) {
    const filePath = path.join(webDir, "client", "public", "history", latest.runId, name);
    if (!fs.existsSync(filePath)) fail(`published run missing ${name}: ${latest.runId}`);
  }
  console.log(`[check] acceptance latestRun=${latest.runId}`);
}

function main() {
  const modeIndex = process.argv.indexOf("--mode");
  const mode = modeIndex >= 0 ? process.argv[modeIndex + 1] : "default";
  switch (mode) {
    case "config":
      checkConfigMode();
      break;
    case "install":
      checkInstallMode();
      break;
    case "browser":
      checkBrowserMode();
      break;
    case "migration":
      checkMigrationMode();
      break;
    case "pipeline":
      checkPipelineMode();
      break;
    case "acceptance":
      checkAcceptanceMode();
      break;
    case "default":
      checkConfigMode();
      checkBrowserMode();
      break;
    default:
      fail(`unknown mode: ${mode}`);
  }
}

main();
