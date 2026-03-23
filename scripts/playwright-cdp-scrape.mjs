#!/usr/bin/env node
/**
 * Playwright CDP scraper (headed via user's real Chrome)
 * - Connects to an existing Chrome started with: --remote-debugging-port=9222
 * - Uses the already-logged-in session for sites like Pinterest/Behance/etc.
 * - Extracts item links from the search result page, then visits each item and extracts best image URL.
 *
 * Usage:
 *   node skills/design-plan/scripts/playwright-cdp-scrape.mjs "<query>" --site pinterest --n 3
 *
 * Notes:
 * - This is a best-effort extractor; selectors can break.
 * - If a site shows a wall, it will pause for manual handling.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline";
import { chromium } from "playwright";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, "..");

function usage(code = 0) {
  console.log(`Usage:\n  node skills/design-plan/scripts/playwright-cdp-scrape.mjs "<query>" --site <siteId> [--n 3] [--cdp http://127.0.0.1:9222]\n\nExample:\n  node skills/design-plan/scripts/playwright-cdp-scrape.mjs "年货节海报" --site pinterest --n 3`);
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  const args = { query: rest[0], site: null, n: 3, cdp: "http://127.0.0.1:9222" };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--site") args.site = String(rest[++i]);
    else if (a === "--n") args.n = Number(rest[++i]);
    else if (a === "--cdp") args.cdp = String(rest[++i]);
    else if (a === "--help" || a === "-h") usage(0);
  }
  if (!args.site) throw new Error("--site is required");
  return args;
}

function askEnter(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`\n[manual] ${prompt}\nPress ENTER to continue...`, () => {
      rl.close();
      resolve();
    });
  });
}

function blockedLike(text, siteId = "") {
  const low = String(text || "").toLowerCase();
  // NOTE: Google pages often contain consent/cookie copy even when not actually blocked.
  // For google_images we only treat hard signals as blocked.
  const hard = [
    "captcha",
    "unusual traffic",
    "access denied",
    "checking your browser",
    "cloudflare",
    "verify you are",
    "请输入您在图片中看到的字符",
  ];
  const soft = [
    "登录",
    "注册",
    "sign in",
    "log in",
    "before you continue",
    "consent",
    "cookies",
    "privacy",
  ];

  if (siteId === "google_images") {
    return hard.some((k) => low.includes(k));
  }
  return hard.some((k) => low.includes(k)) || soft.some((k) => low.includes(k));
}

function rand(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

async function humanPause(page, label = "") {
  // A bit of jitter + occasional small scroll to look less robotic.
  const base = rand(650, 1400);
  const extra = Math.random() < 0.25 ? rand(800, 1600) : 0;
  if (Math.random() < 0.35) {
    try {
      await page.mouse.wheel(0, rand(200, 900));
    } catch {}
  }
  await page.waitForTimeout(base + extra);
}

async function bestImageFromPage(page, imageHint = "") {
  if (imageHint) return imageHint;

  const og = await page
    .$eval('meta[property="og:image"]', (el) => el.getAttribute("content"))
    .catch(() => "");
  if (og) return og;

  const tw = await page
    .$eval('meta[name="twitter:image"]', (el) => el.getAttribute("content"))
    .catch(() => "");
  if (tw) return tw;

  // Pinterest fallback: try to locate a pinimg image in the main content.
  const pinImg = await page
    .evaluate(() => {
      const imgs = Array.from(document.images || []);
      const cand = imgs
        .map((i) => i.currentSrc || i.src)
        .filter((u) => u && u.includes("pinimg.com"));
      // Prefer 736x/1200x style urls if present
      const preferred = cand.find((u) => /\/\d{2,4}x\//.test(u)) || cand[0];
      return preferred || "";
    })
    .catch(() => "");
  if (pinImg) return pinImg;

  // Generic fallback: largest image on page by naturalWidth/Height (best-effort)
  const img = await page
    .evaluate(() => {
      const imgs = Array.from(document.images || []);
      const cand = imgs
        .map((i) => ({ src: i.currentSrc || i.src, w: i.naturalWidth || 0, h: i.naturalHeight || 0 }))
        .filter((x) => x.src && x.w * x.h > 220 * 220)
        .sort((a, b) => b.w * b.h - a.w * a.h)[0];
      return cand?.src || "";
    })
    .catch(() => "");
  return img || "";
}

const SITE = {
  pinterest: {
    name: "Pinterest",
    searchUrl: (q) => `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`,
    pickItems: async (page, n) => {
      // Pins are links containing /pin/
      await page.waitForTimeout(1500);
      await page.mouse.wheel(0, 1800);
      await page.waitForTimeout(1200);
      const links = await page.$$eval('a[href*="/pin/"]', (as) => {
        const out = [];
        for (const a of as) {
          const href = a.href;
          const text = (a.textContent || "").trim();
          if (!href) continue;
          if (!out.some((x) => x.page_url === href)) out.push({ name: text || "Pin", page_url: href });
        }
        return out;
      });
      return links.slice(0, n);
    },
  },
  behance: {
    name: "Behance",
    searchUrl: (q) => `https://www.behance.net/search/projects?search=${encodeURIComponent(q)}`,
    pickItems: async (page, n) => {
      await page.waitForTimeout(1500);
      await page.mouse.wheel(0, 1600);
      await page.waitForTimeout(1200);
      const links = await page.$$eval('a[href*="/gallery/"]', (as) => {
        const out = [];
        for (const a of as) {
          const href = a.href;
          const text = (a.textContent || "").trim();
          if (!href) continue;
          if (!out.some((x) => x.page_url === href)) out.push({ name: text || "Project", page_url: href });
        }
        return out;
      });
      return links.slice(0, n);
    },
  },
  zcool: {
    name: "站酷 (ZCOOL)",
    searchUrl: (q) => `https://www.zcool.com.cn/search/content?word=${encodeURIComponent(q)}`,
    pickItems: async (page, n) => {
      await page.waitForTimeout(1800);
      await page.mouse.wheel(0, 1600);
      await page.waitForTimeout(1200);
      const links = await page.$$eval('a[href*="/work/"]', (as) => {
        const out = [];
        for (const a of as) {
          const href = a.href;
          const text = (a.textContent || "").trim();
          if (!href) continue;
          if (!out.some((x) => x.page_url === href)) out.push({ name: text || "Work", page_url: href });
        }
        return out;
      });
      return links.slice(0, n);
    },
  },
  huaban: {
    name: "花瓣网 (Huaban)",
    searchUrl: (q) => `https://huaban.com/search/?q=${encodeURIComponent(q)}`,
    pickItems: async (page, n) => {
      await page.waitForTimeout(2000);
      await page.mouse.wheel(0, 1800);
      await page.waitForTimeout(1500);
      const links = await page.$$eval('a[href*="/pins/"]', (as) => {
        const out = [];
        for (const a of as) {
          const href = a.href;
          const text = (a.textContent || "").trim();
          if (!href) continue;
          if (!out.some((x) => x.page_url === href)) out.push({ name: text || "Pin", page_url: href });
        }
        return out;
      });
      return links.slice(0, n);
    },
  },
  google_images: {
    name: "Google Images",
    searchUrl: (q) => `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`,
    pickItems: async (page, n) => {
      await humanPause(page, "google initial");
      const out = [];

      // Step 1: Collect source page URLs by clicking thumbnails.
      const candidates = [
        ...((await page.$$('a[href] img')) || []),
        ...((await page.$$('img[alt][src]')) || []),
      ];

      for (const el of candidates.slice(0, 120)) {
        if (out.length >= n) break;
        try {
          await el.click({ timeout: 1500 });
          await humanPause(page, "google after thumb click");

          const sourcePageUrl = await page.evaluate(() => {
            const links = Array.from(document.querySelectorAll('a'))
              .map((a) => a.href)
              .filter(Boolean)
              .filter((h) => /^https?:\/\//.test(h));

            const bad = (h) =>
              h.includes('google.') ||
              h.includes('webcache.googleusercontent.com') ||
              h.includes('translate.google') ||
              h.includes('/search?') ||
              h.includes('policies.google') ||
              h.includes('accounts.google');

            return links.find((h) => !bad(h)) || '';
          });

          if (sourcePageUrl && !out.some((x) => x.page_url === sourcePageUrl)) {
            out.push({ name: "Source", page_url: sourcePageUrl });
          }
        } catch {
          // ignore
        }
      }

      return out.slice(0, n);
    },
  },
};

async function main() {
  const args = parseArgs(process.argv);
  const site = SITE[args.site];
  if (!site) throw new Error(`Unknown site: ${args.site}`);

  // Connect to user's Chrome
  const browser = await chromium.connectOverCDP(args.cdp);
  const context = browser.contexts()[0] || (await browser.newContext());
  const page = context.pages()[0] || (await context.newPage());

  const searchUrl = site.searchUrl(args.query);
  await page.goto(searchUrl, { waitUntil: "domcontentloaded" });
  await humanPause(page, "after goto search");

  const bodyText = await page.textContent("body").catch(() => "");
  if (blockedLike(bodyText, args.site)) {
    // Non-blocking by default: don't hang in non-interactive pipelines.
    // If user wants to intervene manually, they should run this script directly in a TTY.
    console.log(JSON.stringify({ ok: false, reason: "blocked/login wall", site: site.name, searchUrl }, null, 2));
    await browser.close();
    process.exit(2);
  }

  await humanPause(page, "before picking items");
  const items = await site.pickItems(page, args.n);
  if (!items.length) {
    console.log(JSON.stringify({ ok: false, reason: "no items parsed", site: site.name, searchUrl }, null, 2));
    await browser.close();
    process.exit(2);
  }

  const results = [];
  for (const it of items.slice(0, args.n)) {
    await humanPause(page, "between items");
    await page.goto(it.page_url, { waitUntil: "domcontentloaded" }).catch(async () => {
      await page.goto(it.page_url, { waitUntil: "load" });
    });
    await humanPause(page, "after goto item");

    // Minor mouse movement to reduce bot-like behavior
    try {
      const vp = page.viewportSize();
      if (vp) await page.mouse.move(rand(40, vp.width - 40), rand(40, vp.height - 40), { steps: rand(8, 18) });
    } catch {}

    const t = await page.title().catch(() => it.name);
    const img = await bestImageFromPage(page, it._image_url_hint || "");

    results.push({ site: site.name, name: t || it.name, page_url: it.page_url, image_url: img });
  }

  process.stdout.write(JSON.stringify({ ok: true, site: site.name, searchUrl, results }, null, 2));

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
