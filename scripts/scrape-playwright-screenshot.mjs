#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { scrapeScreenshotSites } from "./lib/browser-scrape-core.mjs";
import { getRuntimeConfig } from "./lib/runtime-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, "..");

function usage(code = 0) {
  console.log(
    `Usage:\n  node scripts/scrape-playwright-screenshot.mjs "<query>" [--sites a,b,c] [--out out/results.csv] [--skipped out/skipped.csv] [--screenshots out/screenshots] [--channel chrome|msedge|chromium] [--headed] [--user-data-dir /path/to/profile]`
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
    sites: null,
    out: "out/results.csv",
    skipped: "out/skipped.csv",
    screenshots: "out/screenshots",
    channel: runtime.browser.playwrightChannel || "",
    headless: runtime.browser.playwrightHeadless,
    userDataDir: runtime.browser.playwrightUserDataDir || "",
    waitAfterNavigateMs: runtime.browser.waitAfterNavigateMs,
    waitBetweenShotsMs: runtime.browser.waitBetweenShotsMs,
  };

  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--sites") args.sites = String(rest[++i]).split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--out") args.out = String(rest[++i]);
    else if (a === "--skipped") args.skipped = String(rest[++i]);
    else if (a === "--screenshots") args.screenshots = String(rest[++i]);
    else if (a === "--channel") args.channel = String(rest[++i]);
    else if (a === "--headed") args.headless = false;
    else if (a === "--headless") args.headless = true;
    else if (a === "--user-data-dir") args.userDataDir = String(rest[++i] || "");
    else if (a === "--help" || a === "-h") usage(0);
  }
  return args;
}

function launchOptions(channel, headless) {
  const options = {
    headless,
    args: ["--disable-blink-features=AutomationControlled"],
  };

  if (channel && channel !== "chromium") {
    options.channel = channel;
    return options;
  }

  return options;
}

async function main() {
  const args = parseArgs(process.argv);
  let browser = null;
  let context = null;
  let closeAll = async () => {};

  if (args.userDataDir) {
    context = await chromium.launchPersistentContext(args.userDataDir, {
      ...launchOptions(args.channel, args.headless),
      viewport: { width: 1600, height: 1200 },
    });
    closeAll = async () => {
      await context.close().catch(() => {});
    };
  } else {
    browser = await chromium.launch(launchOptions(args.channel, args.headless));
    context = await browser.newContext({
      viewport: { width: 1600, height: 1200 },
    });
    closeAll = async () => {
      await context.close().catch(() => {});
      await browser.close().catch(() => {});
    };
  }

  const result = await scrapeScreenshotSites({
    baseDir,
    query: args.query,
    sites: args.sites,
    out: args.out,
    skipped: args.skipped,
    screenshots: args.screenshots,
    waitAfterNavigateMs: args.waitAfterNavigateMs,
    waitBetweenShotsMs: args.waitBetweenShotsMs,
    openPage: async () => {
      const page = await context.newPage();
      return {
        page,
        close: async () => page.close().catch(() => {}),
      };
    },
    closeAll,
  });

  console.log(`Wrote: ${result.outPath}`);
  console.log(`Wrote: ${result.skippedPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
