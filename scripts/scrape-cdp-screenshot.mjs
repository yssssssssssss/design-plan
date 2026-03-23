#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { getRuntimeConfig } from './lib/runtime-config.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, '..');

function usage(code = 0) {
  console.log(`Usage:\n  node skills/design-plan/scripts/scrape-cdp-screenshot.mjs "<query>" --cdp http://127.0.0.1:18800 [--sites a,b,c] [--out out/results.csv] [--skipped out/skipped.csv] [--screenshots out/screenshots]`);
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  const args = { query: rest[0], cdp: 'http://127.0.0.1:18800', sites: null, out: 'out/results.csv', skipped: 'out/skipped.csv', screenshots: 'out/screenshots' };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--cdp') args.cdp = String(rest[++i]);
    else if (a === '--sites') args.sites = String(rest[++i]).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--out') args.out = String(rest[++i]);
    else if (a === '--skipped') args.skipped = String(rest[++i]);
    else if (a === '--screenshots') args.screenshots = String(rest[++i]);
    else if (a === '--help' || a === '-h') usage(0);
  }
  return args;
}

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }
function csvEscape(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function encodeQuery(q) { return encodeURIComponent(q); }
function slugify(q) { return q.trim().toLowerCase().replace(/['"`]/g, '').replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '').replace(/-+/g, '-'); }

function pageSignals(text, siteId = '', currentUrl = '') {
  const raw = String(text || '');
  const low = raw.toLowerCase();
  const url = String(currentUrl || '').toLowerCase();

  const hardVerification = (
    ['captcha', 'verify you are', 'unusual traffic', 'access denied', 'cloudflare', 'checking your browser'].some((k) => low.includes(k)) ||
    ['安全验证'].some((k) => raw.includes(k))
  );

  const consentLike = ['before you continue', 'consent', 'accept all', 'i agree'].some((k) => low.includes(k));
  const loginLike = ['log in to continue', 'sign in to continue', 'please log in', 'sign up to continue'].some((k) => low.includes(k)) || raw.includes('登录') || raw.includes('注册');

  const looksLikeSearch = (
    (siteId === 'pinterest' && (url.includes('pinterest.com/search/') || raw.includes('Pinterest') || raw.includes('Pin') || low.includes('/pin/'))) ||
    (siteId === 'huaban' && (url.includes('huaban.com/search') || raw.includes('花瓣') || low.includes('/pins/'))) ||
    (siteId === 'zcool' && (url.includes('zcool.com.cn/search') || raw.includes('站酷') || low.includes('/work/'))) ||
    (siteId === 'google_images')
  );

  return {
    hardVerification,
    consentLike,
    loginLike,
    looksLikeSearch,
  };
}

async function bodyText(page) {
  return page.textContent('body').catch(() => '');
}

async function humanWait(page, ms) {
  await page.waitForTimeout(ms);
}

async function main() {
  const args = parseArgs(process.argv);
  const runtime = getRuntimeConfig(baseDir);
  const conf = readJson(path.join(baseDir, 'scripts', 'sites.json'));
  const q = encodeQuery(args.query);
  const slug = slugify(args.query);
  const siteIds = (args.sites ?? conf.defaultSites).map((s) => String(s).trim()).filter(Boolean);
  const outPath = path.resolve(baseDir, args.out);
  const skippedPath = path.resolve(baseDir, args.skipped);
  const screenshotsDir = path.resolve(baseDir, args.screenshots);
  ensureDir(path.dirname(outPath));
  ensureDir(path.dirname(skippedPath));
  ensureDir(screenshotsDir);

  const browser = await chromium.connectOverCDP(args.cdp);
  const context = browser.contexts()[0] || (await browser.newContext({ viewport: { width: 1600, height: 1200 } }));
  const results = [];
  const skipped = [];

  for (const siteId of siteIds) {
    const site = conf.sites[siteId];
    if (!site) { skipped.push({ site: siteId, search_url: '', reason: 'unknown site id' }); continue; }
    const searchUrl = site.searchUrl.replaceAll('{{q}}', q).replaceAll('{{slug}}', slug);
    const page = await context.newPage();
    await page.setViewportSize({ width: 1600, height: 1200 }).catch(() => {});

    let navTimedOut = false;
    try {
      await page.goto(searchUrl, { waitUntil: 'commit', timeout: 20000 });
      await humanWait(page, runtime.browser.waitAfterNavigateMs);
    } catch (e) {
      navTimedOut = true;
      await humanWait(page, runtime.browser.waitAfterNavigateMs).catch(() => {});
    }

    const currentUrl = page.url();
    const text = await bodyText(page);
    const pageLooksUsable = !!(text && text.trim()) || (currentUrl && currentUrl !== 'about:blank');
    if (!pageLooksUsable) {
      skipped.push({ site: site.name, search_url: searchUrl, reason: navTimedOut ? 'open timeout' : 'open failed' });
      await page.close().catch(() => {});
      continue;
    }
    const signals = pageSignals(text, siteId, currentUrl);

    for (let i = 1; i <= 3; i++) {
      const shot = path.join(screenshotsDir, `${siteId}.search-${i}.png`);
      await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
      await page.mouse.wheel(0, 850).catch(() => {});
      await humanWait(page, runtime.browser.waitBetweenShotsMs);
    }

    if (signals.hardVerification) {
      skipped.push({ site: site.name, search_url: searchUrl, reason: 'verification/captcha' });
    } else {
      results.push({ site: site.name, name: `${site.name} search (screenshot)`, page_url: currentUrl || searchUrl, image_url: '' });
      if (!signals.looksLikeSearch && signals.consentLike) {
        skipped.push({ site: site.name, search_url: searchUrl, reason: 'soft-consent' });
      } else if (!signals.looksLikeSearch && signals.loginLike) {
        skipped.push({ site: site.name, search_url: searchUrl, reason: 'soft-login' });
      }
    }

    await page.close().catch(() => {});
  }

  await browser.close().catch(() => {});

  fs.writeFileSync(outPath, 'site,name,page_url,image_url\n' + results.map((r) => [r.site, r.name, r.page_url, r.image_url].map(csvEscape).join(',')).join('\n') + (results.length ? '\n' : ''), 'utf8');
  fs.writeFileSync(skippedPath, 'site,search_url,reason\n' + skipped.map((r) => [r.site, r.search_url, r.reason].map(csvEscape).join(',')).join('\n') + (skipped.length ? '\n' : ''), 'utf8');
  console.log(`Wrote: ${outPath}`);
  console.log(`Wrote: ${skippedPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
