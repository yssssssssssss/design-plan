#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { getRuntimeConfig } from './lib/runtime-config.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, '..');

function usage(exitCode = 0) {
  console.log(
    `Usage: node ${path.join(
      '{baseDir}',
      'scripts',
      'run.mjs'
    )} "<query>" [--n 3] [--sites a,b,c] [--out out/results.csv] [--skipped out/skipped.csv] [--screenshots out/screenshots] [--no-pkill] [--interactive]`
  );
  console.log(`Example: node ${path.join('skills','design-plan','scripts','run.mjs')} "2026 年度配色方案" --n 3`);
  process.exit(exitCode);
}

function parseArgs(argv) {
  const args = { query: null, n: 3, sites: null, out: 'out/results.csv', skipped: 'out/skipped.csv', screenshots: 'out/screenshots', pkill: true, interactive: false };
  const rest = argv.slice(2);
  if (rest.length === 0) usage(1);
  if (rest[0] === '--help' || rest[0] === '-h') usage(0);
  args.query = rest[0];
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--n') args.n = Number(rest[++i]);
    else if (a === '--sites') args.sites = String(rest[++i]).split(',').map(s => s.trim()).filter(Boolean);
    else if (a === '--out') args.out = rest[++i];
    else if (a === '--skipped') args.skipped = rest[++i];
    else if (a === '--screenshots') args.screenshots = rest[++i];
    else if (a === '--no-pkill') args.pkill = false;
    else if (a === '--interactive') args.interactive = true;
    else if (a === '--help' || a === '-h') usage(0);
  }
  if (!args.query) usage(1);
  if (!Number.isFinite(args.n) || args.n <= 0) throw new Error('--n must be a positive number');
  return args;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function csvEscape(v) {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function encodeQuery(q) {
  return encodeURIComponent(q);
}

function slugify(q) {
  return q
    .trim()
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
}

function ab(args) {
  // args: array like ['open', url, '--headed', '--session', session]
  return execFileSync('agent-browser', args, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
}

function safeAb(args) {
  try {
    return { ok: true, out: ab(args) };
  } catch (e) {
    return { ok: false, out: (e.stdout || '') + (e.stderr || '') + String(e.message || e) };
  }
}

function closeSession(session) {
  safeAb(['close', '--session', session]);
}

function sleepMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function blockedReason(text, siteId = '') {
  const raw = String(text || '');
  const low = raw.toLowerCase();

  const strongCaptcha = ['captcha', 'verify you are', 'unusual traffic', 'access denied', 'cloudflare', 'checking your browser'];
  const zhCaptcha = ['安全验证'];
  if (strongCaptcha.some(k => low.includes(k)) || zhCaptcha.some(k => raw.includes(k))) return 'verification/captcha';

  const strongLogin = ['log in to continue', 'sign in to continue', 'please log in', 'sign up to continue'];
  if (strongLogin.some(k => low.includes(k))) return 'login wall';

  const strongConsent = ['before you continue', 'consent', 'accept all', 'i agree'];
  if (strongConsent.some(k => low.includes(k))) return 'consent wall';

  const genericZhLoginSignals = ['注册', '登录'];
  const genericZhCaptchaSignals = ['验证'];
  const hasResultSignals = (
    low.includes('/pin/') ||
    low.includes('/work/') ||
    low.includes('tbm=isch') ||
    low.includes('/search/?q=') ||
    raw.includes('站酷') ||
    raw.includes('花瓣') ||
    raw.includes('Pinterest') ||
    raw.includes('Google')
  );

  if (!hasResultSignals) {
    if (genericZhCaptchaSignals.some(k => raw.includes(k))) return 'verification/captcha';
    if (genericZhLoginSignals.some(k => raw.includes(k))) return 'login wall';
  }

  return '';
}

function promptEnter(msg) {
  process.stdout.write(`\n[interactive] ${msg}\nPress ENTER to continue...`);
  // Read a single line from stdin (TTY)
  try {
    fs.readSync(0, Buffer.alloc(1), 0, 1);
  } catch {}
  process.stdout.write('\n');
}

function ogImage(session) {
  const j = safeAb([
    'eval',
    "document.querySelector('meta[property=\\\"og:image\\\"]')?.content || document.querySelector('meta[name=\\\"twitter:image\\\"]')?.content || ''",
    '--json',
    '--session',
    session,
  ]);
  if (!j.ok) return '';
  try {
    const obj = JSON.parse(j.out);
    return obj?.data?.result || '';
  } catch {
    return '';
  }
}

function googleImagesResults(session, n) {
  // Robust path: parse imgrefurl/imgurl directly from Google Images result links.
  const j = safeAb([
    'eval',
    `(() => {
      const max = ${Math.max(1, Number.isFinite(Number(n)) ? Number(n) : 3)};
      const abs = (u) => {
        try { return new URL(u, location.origin).toString(); }
        catch { return ''; }
      };
      const isHttp = (u) => /^https?:\\/\\//i.test(u || '');
      const isGoogleOwned = (u) => {
        try {
          const h = new URL(u).hostname.toLowerCase();
          return h.includes('google.') || h.endsWith('googleusercontent.com') || h.endsWith('gstatic.com');
        } catch {
          return true;
        }
      };

      const out = [];
      const seen = new Set();

      const anchors = Array.from(document.querySelectorAll('a[href]'));
      for (const a of anchors) {
        const hrefRaw = a.getAttribute('href') || '';
        if (!hrefRaw) continue;

        const href = abs(hrefRaw);
        if (!href) continue;

        let pageUrl = '';
        let imageUrl = '';
        try {
          const u = new URL(href);
          if (u.pathname === '/imgres' || u.searchParams.has('imgurl') || u.searchParams.has('imgrefurl')) {
            pageUrl = u.searchParams.get('imgrefurl') || u.searchParams.get('url') || '';
            imageUrl = u.searchParams.get('imgurl') || '';
          }
        } catch {}

        if (pageUrl) pageUrl = abs(pageUrl);
        if (imageUrl) imageUrl = abs(imageUrl);

        if (!imageUrl) {
          const img = a.querySelector('img');
          const candidate = img?.currentSrc || img?.src || '';
          if (candidate) imageUrl = abs(candidate);
        }

        if (!isHttp(pageUrl) || !isHttp(imageUrl)) continue;
        if (isGoogleOwned(pageUrl)) continue;

        const title =
          (a.getAttribute('aria-label') ||
            a.querySelector('img')?.alt ||
            a.textContent ||
            '').replace(/\\s+/g, ' ').trim() ||
          'Google image result';

        const key = pageUrl + '|' + imageUrl;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ name: title, page_url: pageUrl, image_url: imageUrl });

        if (out.length >= max * 3) break;
      }

      return out.slice(0, max);
    })()`,
    '--json',
    '--session',
    session,
  ]);
  if (!j.ok) return [];
  try {
    const obj = JSON.parse(j.out);
    const rows = Array.isArray(obj?.data?.result) ? obj.data.result : [];
    return rows
      .filter(r => r && r.page_url && r.image_url)
      .map(r => ({
        name: String(r.name || 'Google image result'),
        page_url: String(r.page_url || ''),
        image_url: String(r.image_url || ''),
      }))
      .slice(0, n);
  } catch {
    return [];
  }
}

function googleImagesExtract(session) {
  // Try to get the source page URL (not google) + best image URL from the preview.
  const j = safeAb([
    'eval',
    `(() => {
      const links = Array.from(document.querySelectorAll('a')).map(a => a.href).filter(Boolean);
      const src = links.find(h => !h.includes('google.') && /^https?:\/\//.test(h)) || '';
      const imgs = Array.from(document.images || []).map(i => i.currentSrc || i.src).filter(Boolean);
      const img = imgs.find(u => /^https?:\/\//.test(u) && !u.includes('gstatic.com') && !u.includes('googleusercontent.com'))
        || imgs.find(u => /^https?:\/\//.test(u))
        || '';
      return { sourcePageUrl: src, imageUrl: img };
    })()`,
    '--json',
    '--session',
    session,
  ]);
  if (!j.ok) return { sourcePageUrl: '', imageUrl: '' };
  try {
    const obj = JSON.parse(j.out);
    return obj?.data?.result || { sourcePageUrl: '', imageUrl: '' };
  } catch {
    return { sourcePageUrl: '', imageUrl: '' };
  }
}

function snapshot(session, depth = 22) {
  const s = safeAb(['snapshot', '-c', '-d', String(depth), '--session', session]);
  return s.ok ? s.out : '';
}

function openHeaded(url, session) {
  const attempts = [0, 2000, 4000];
  let lastOut = '';

  for (let i = 0; i < attempts.length; i++) {
    if (attempts[i] > 0) sleepMs(attempts[i]);

    const o = safeAb(['open', url, '--headed', '--session', session]);
    lastOut = o.out || '';
    if (!o.ok) continue;

    // Ensure fixed viewport for predictable screenshots / consistent parsing.
    // Increased from 1280x720 to improve search-result readability for screenshot-first workflows.
    safeAb(['set', 'viewport', '1600', '1200', '--session', session]);

    // Use a more human cadence: initial settle, tiny scrolls, more settle.
    safeAb(['wait', '2500', '--session', session]);
    safeAb(['scroll', 'down', '220', '--session', session]);
    safeAb(['wait', '700', '--session', session]);
    safeAb(['scroll', 'up', '120', '--session', session]);
    safeAb(['wait', '1200', '--session', session]);

    return { ok: true, out: o.out, attempts: i + 1 };
  }

  return { ok: false, out: lastOut, attempts: attempts.length };
}

function safeShot(session, outPath, { full = false } = {}) {
  const args = ['screenshot'];
  if (full) args.push('--full');
  args.push(outPath, '--session', session);
  const r = safeAb(args);
  return r.ok;
}

function pickItemLinks(siteId, searchUrl, snapText, n, confSiteItemPatterns = null) {
  const items = [];
  const add = (name, pageUrl) => {
    if (!pageUrl) return;
    if (items.some(x => x.page_url === pageUrl)) return;
    items.push({ name, page_url: pageUrl });
  };

  if (siteId === 'unsplash') {
    const re = /- figure:\s*\n\s*- link \"([^\"]+)\" \[ref=[^\]]+\]:\s*\n\s*- \/url: (\/photos\/[^\s]+)/g;
    let m;
    while ((m = re.exec(snapText)) && items.length < n) add(m[1], 'https://unsplash.com' + m[2]);
    return items;
  }

  if (siteId === 'pexels') {
    const re = /- link \"([^\"]+)\" \[ref=[^\]]+\]:\s*\n\s*- \/url: (\/photo\/[^\s]+)/g;
    let m;
    while ((m = re.exec(snapText)) && items.length < n) add(m[1], 'https://www.pexels.com' + m[2]);
    return items;
  }

  if (siteId === 'pixabay') {
    const re = /- link \"([^\"]+)\" \[ref=[^\]]+\]:\s*\n\s*- \/url: (\/(?:photos|illustrations)\/[^\s]+)/g;
    let m;
    while ((m = re.exec(snapText)) && items.length < n) add(m[1], 'https://pixabay.com' + m[2]);
    return items;
  }

  if (siteId === 'colorhunt') {
    const ids = [];
    const re = /\/palette\/(\w+)/g;
    let m;
    while ((m = re.exec(snapText)) && ids.length < n) {
      if (!ids.includes(m[1])) ids.push(m[1]);
    }
    for (const id of ids) add(`Palette ${id}`, `https://colorhunt.co/palette/${id}`);
    return items;
  }

  // Generic fallback: first N non-login links
  const re = /- link \"([^\"]+)\" \[ref=[^\]]+\]:\s*\n\s*- \/url: (https?:\/\/\S+|\/\S+)/g;
  let m;
  while ((m = re.exec(snapText)) && items.length < n) {
    const title = m[1].trim();
    const u = m[2];
    const full = new URL(u, searchUrl).toString();
    if (/login|signin|signup|\/about|\/privacy|\/terms|\/help/i.test(full)) continue;
    if (!title || /^(photos|illustrations|popular|new|random|collection|explore|get pro|pro)$/i.test(title)) continue;
    // If this site defines itemPatterns, require them.
    if (Array.isArray(confSiteItemPatterns) && confSiteItemPatterns.length) {
      if (!confSiteItemPatterns.some(p => full.includes(p))) continue;
    }
    add(title, full);
  }
  return items;
}

function maybePkillChromeForTesting(enabled) {
  if (!enabled) return;
  // macOS-only-ish fallback; harmless elsewhere.
  try { execFileSync('pkill', ['-f', 'Google Chrome for Testing'], { stdio: 'ignore' }); } catch {}
}

async function main() {
  const args = parseArgs(process.argv);
  const runtime = getRuntimeConfig(baseDir);
  const conf = readJson(path.join(baseDir, 'scripts', 'sites.json'));

  const q = encodeQuery(args.query);
  const slug = slugify(args.query);

  const siteIds = (args.sites ?? conf.defaultSites)
    .map((s) => String(s).trim())
    .filter(Boolean)
    .filter((s) => s.toLowerCase() !== "undefined");

  // Always resolve relative paths against the skill baseDir to avoid surprises.
  const outPath = path.resolve(baseDir, args.out);
  const skippedPath = path.resolve(baseDir, args.skipped);
  ensureDir(path.dirname(outPath));
  ensureDir(path.dirname(skippedPath));

  const results = [];
  const skipped = [];

  // Optional screenshot outputs (for moodboard preview / anti-hotlinking fallback)
  const screenshotsDir = path.resolve(baseDir, args.screenshots || 'out/screenshots');
  ensureDir(screenshotsDir);

  // Search-page scrolling screenshot policy:
  // capture 3 viewports: after each screenshot, scroll down by one viewport height.
  const SEARCH_SHOTS = 3;

  for (const siteId of siteIds) {
    const site = conf.sites[siteId];
    if (!site) {
      skipped.push({ site: siteId, search_url: '', reason: 'unknown site id' });
      continue;
    }
    const session = `ps-${siteId}-${Date.now().toString(36)}`;

    const searchUrl = site.searchUrl
      .replaceAll('{{q}}', q)
      .replaceAll('{{slug}}', slug);

    const opened = openHeaded(searchUrl, session);
    if (!opened.ok) {
      skipped.push({ site: site.name, search_url: searchUrl, reason: 'open failed' });
      closeSession(session);
      sleepMs(800);
      maybePkillChromeForTesting(args.pkill);
      continue;
    }

    const s = snapshot(session, 24);
    safeAb(['wait', String(runtime.browser.waitBetweenShotsMs), '--session', session]);

    // Screenshot: search page (3 viewports). After each shot, scroll down by one viewport height.
    for (let i = 1; i <= SEARCH_SHOTS; i++) {
      const siteShot = path.join(screenshotsDir, `${siteId}.search-${i}.png`);
      safeShot(session, siteShot, { full: false });
      // scroll by ~1 viewport
      safeAb(['scroll', 'down', '720', '--session', session]);
      safeAb(['wait', String(runtime.browser.waitBetweenShotsMs), '--session', session]);
    }

    const reason = blockedReason(s, siteId);
    if (reason) {
      if (args.interactive) {
        promptEnter(`${site.name} hit: ${reason}. Please complete any login/verification/consent in the opened browser window.`);
        const s2 = snapshot(session, 24);
        const reason2 = blockedReason(s2, siteId);
        if (reason2) {
          skipped.push({ site: site.name, search_url: searchUrl, reason: reason2 });
          closeSession(session);
          sleepMs(800);
          maybePkillChromeForTesting(args.pkill);
          continue;
        }
        // proceed
      } else {
        skipped.push({ site: site.name, search_url: searchUrl, reason });
        closeSession(session);
        sleepMs(800);
        maybePkillChromeForTesting(args.pkill);
        continue;
      }
    }

    // New policy: avoid clicking into individual items to reduce login-wall triggers.
    // We ONLY collect search-page screenshots for the moodboard.
    // (Optional: future enhancement could parse some URLs without navigation, but keep it off by default.)
    results.push({ site: site.name, name: `${site.name} search (screenshot)`, page_url: searchUrl, image_url: '' });

    // Close after each site to avoid Dock accumulation
    closeSession(session);
    sleepMs(1000);
    maybePkillChromeForTesting(args.pkill);
  }

  // Write CSVs
  const header = 'site,name,page_url,image_url\n';
  const lines = results.map(r => [r.site, r.name, r.page_url, r.image_url].map(csvEscape).join(',')).join('\n');
  fs.writeFileSync(outPath, header + (lines ? lines + '\n' : ''), 'utf8');

  const sHeader = 'site,search_url,reason\n';
  const sLines = skipped.map(r => [r.site, r.search_url, r.reason].map(csvEscape).join(',')).join('\n');
  fs.writeFileSync(skippedPath, sHeader + (sLines ? sLines + '\n' : ''), 'utf8');

  console.log(`Wrote: ${outPath}`);
  console.log(`Wrote: ${skippedPath}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
