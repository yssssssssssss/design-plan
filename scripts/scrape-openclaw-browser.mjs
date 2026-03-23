#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getRuntimeConfig } from './lib/runtime-config.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, '..');

function usage(code = 0) {
  console.log(`Usage:\n  node skills/design-plan/scripts/scrape-openclaw-browser.mjs "<query>" [--profile user|chrome-relay] [--sites a,b,c] [--out out/results.csv] [--skipped out/skipped.csv] [--screenshots out/screenshots]`);
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  const args = { query: rest[0], profile: 'user', sites: null, out: 'out/results.csv', skipped: 'out/skipped.csv', screenshots: 'out/screenshots' };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--profile') args.profile = String(rest[++i]);
    else if (a === '--sites') args.sites = String(rest[++i]).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--out') args.out = rest[++i];
    else if (a === '--skipped') args.skipped = rest[++i];
    else if (a === '--screenshots') args.screenshots = rest[++i];
    else if (a === '--help' || a === '-h') usage(0);
  }
  if (!['user', 'chrome-relay'].includes(args.profile)) throw new Error('--profile must be user or chrome-relay');
  return args;
}

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }
function csvEscape(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function encodeQuery(q) { return encodeURIComponent(q); }
function slugify(q) { return q.trim().toLowerCase().replace(/['"`]/g, '').replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '').replace(/-+/g, '-'); }

function ocBrowser(profile, args, { json = false } = {}) {
  const cmd = ['openclaw', 'browser', '--browser-profile', profile];
  if (json) cmd.push('--json');
  cmd.push(...args);
  return execFileSync(cmd[0], cmd.slice(1), { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
}

function safeOcBrowser(profile, args, opts = {}) {
  try {
    return { ok: true, out: ocBrowser(profile, args, opts) };
  } catch (e) {
    return { ok: false, out: String((e.stdout || '') + (e.stderr || '') + (e.message || e)) };
  }
}

function browserTabs(profile) {
  const r = safeOcBrowser(profile, ['tabs'], { json: true });
  if (!r.ok) return [];
  try {
    const obj = JSON.parse(r.out);
    return Array.isArray(obj?.tabs) ? obj.tabs : Array.isArray(obj) ? obj : [];
  } catch {
    return [];
  }
}

function findNewestTarget(profile, before, expectedUrl = '') {
  const after = browserTabs(profile);
  const beforeIds = new Set(before.map((t) => t.targetId || t.id).filter(Boolean));
  const fresh = after.filter((t) => !beforeIds.has(t.targetId || t.id));
  if (fresh.length === 1) return fresh[0].targetId || fresh[0].id;
  const byUrl = after.find((t) => String(t.url || '').includes(expectedUrl));
  if (byUrl) return byUrl.targetId || byUrl.id;
  const last = after[after.length - 1];
  return last ? (last.targetId || last.id) : '';
}

function wait(profile, targetId, timeMs) {
  safeOcBrowser(profile, ['wait', '--target-id', targetId, '--time', String(timeMs)]);
}

function resize(profile, targetId, width, height) {
  safeOcBrowser(profile, ['resize', String(width), String(height), '--target-id', targetId]);
}

function navigate(profile, targetId, url) {
  return safeOcBrowser(profile, ['navigate', url, '--target-id', targetId]);
}

function snapshot(profile, targetId) {
  const r = safeOcBrowser(profile, ['snapshot', '--target-id', targetId, '--format', 'ai', '--depth', '24']);
  return r.ok ? r.out : '';
}

function screenshot(profile, targetId) {
  const r = safeOcBrowser(profile, ['screenshot', targetId]);
  if (!r.ok) return '';
  const m = r.out.match(/MEDIA:([^\s]+)/);
  return m ? m[1] : '';
}

function close(profile, targetId) {
  safeOcBrowser(profile, ['close', targetId]);
}

function blockedReason(text) {
  const raw = String(text || '');
  const low = raw.toLowerCase();
  const strongCaptcha = ['captcha', 'verify you are', 'unusual traffic', 'access denied', 'cloudflare', 'checking your browser'];
  const zhCaptcha = ['安全验证'];
  if (strongCaptcha.some((k) => low.includes(k)) || zhCaptcha.some((k) => raw.includes(k))) return 'verification/captcha';
  const strongLogin = ['log in to continue', 'sign in to continue', 'please log in', 'sign up to continue'];
  if (strongLogin.some((k) => low.includes(k))) return 'login wall';
  const strongConsent = ['before you continue', 'consent', 'accept all', 'i agree'];
  if (strongConsent.some((k) => low.includes(k))) return 'consent wall';
  return '';
}

function copyIfExists(src, dst) {
  if (src && fs.existsSync(src)) fs.copyFileSync(src, dst);
}

function main() {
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

  const results = [];
  const skipped = [];

  for (const siteId of siteIds) {
    const site = conf.sites[siteId];
    if (!site) { skipped.push({ site: siteId, search_url: '', reason: 'unknown site id' }); continue; }
    const searchUrl = site.searchUrl.replaceAll('{{q}}', q).replaceAll('{{slug}}', slug);

    const before = browserTabs(args.profile);
    const opened = safeOcBrowser(args.profile, ['open', searchUrl]);
    if (!opened.ok) {
      skipped.push({ site: site.name, search_url: searchUrl, reason: 'open failed' });
      continue;
    }

    const targetId = findNewestTarget(args.profile, before, searchUrl);
    if (!targetId) {
      skipped.push({ site: site.name, search_url: searchUrl, reason: 'attach/open target missing' });
      continue;
    }

    resize(args.profile, targetId, 1600, 1200);
    navigate(args.profile, targetId, searchUrl);
    wait(args.profile, targetId, Math.max(3500, runtime.browser.waitAfterNavigateMs));

    for (let i = 1; i <= 3; i++) {
      const shotSrc = screenshot(args.profile, targetId);
      const shotDst = path.join(screenshotsDir, `${siteId}.search-${i}.png`);
      copyIfExists(shotSrc, shotDst);
      safeOcBrowser(args.profile, ['press', 'PageDown', '--target-id', targetId]);
      wait(args.profile, targetId, runtime.browser.waitBetweenShotsMs);
    }

    const snap = snapshot(args.profile, targetId);
    const reason = blockedReason(snap);
    if (reason) skipped.push({ site: site.name, search_url: searchUrl, reason });
    else results.push({ site: site.name, name: `${site.name} search (screenshot)`, page_url: searchUrl, image_url: '' });

    close(args.profile, targetId);
  }

  fs.writeFileSync(outPath, 'site,name,page_url,image_url\n' + results.map((r) => [r.site, r.name, r.page_url, r.image_url].map(csvEscape).join(',')).join('\n') + (results.length ? '\n' : ''), 'utf8');
  fs.writeFileSync(skippedPath, 'site,search_url,reason\n' + skipped.map((r) => [r.site, r.search_url, r.reason].map(csvEscape).join(',')).join('\n') + (skipped.length ? '\n' : ''), 'utf8');
  console.log(`Wrote: ${outPath}`);
  console.log(`Wrote: ${skippedPath}`);
}

main();
