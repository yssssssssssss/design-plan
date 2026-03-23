#!/usr/bin/env node
/**
 * Multi-site scraper using Playwright CDP (user's real Chrome with login state).
 * Produces results.csv (site,name,page_url,image_url)
 *
 * Usage:
 *   node skills/design-plan/scripts/scrape-cdp.mjs "<query>" --cdp http://127.0.0.1:9222 --n 3 --sites pinterest,huaban,zcool,google_images --out <csv>
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function usage(code = 0) {
  console.log(`Usage:\n  node skills/design-plan/scripts/scrape-cdp.mjs "<query>" --cdp http://127.0.0.1:9222 [--n 3] [--sites pinterest,huaban,zcool,google_images] --out <csv>`);
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  const args = {
    query: rest[0],
    cdp: "http://127.0.0.1:9222",
    n: 3,
    sites: "pinterest,huaban,zcool,google_images",
    out: "out/results.csv",
  };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--cdp") args.cdp = String(rest[++i]);
    else if (a === "--n") args.n = Number(rest[++i]);
    else if (a === "--sites") args.sites = String(rest[++i]);
    else if (a === "--out") args.out = String(rest[++i]);
    else if (a === "--help" || a === "-h") usage(0);
  }
  return args;
}

function csvEscape(v) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function runOne(query, site, n, cdp) {
  const script = path.join(__dirname, "playwright-cdp-scrape.mjs");
  try {
    const out = execFileSync(
      "node",
      [script, query, "--site", site, "--n", String(n), "--cdp", cdp],
      { encoding: "utf8", stdio: ["inherit", "pipe", "pipe"] }
    );
    const obj = JSON.parse(out);
    if (!obj.ok) return { ok: false, site, reason: obj.reason || "failed", results: [] };
    return { ok: true, site, results: obj.results || [] };
  } catch (e) {
    // If the child printed JSON to stdout before exiting non-zero, use it.
    const stdout = (e && (e.stdout || e.output?.[1])) ? String(e.stdout || e.output?.[1]) : "";
    const parsed = stdout ? JSON.parse(stdout) : null;
    if (parsed && typeof parsed === 'object') {
      return { ok: false, site, reason: parsed.reason || 'failed', results: [], searchUrl: parsed.searchUrl };
    }
    return { ok: false, site, reason: 'exec failed', results: [] };
  }
}

function main() {
  const args = parseArgs(process.argv);
  const sites = args.sites.split(",").map(s => s.trim()).filter(Boolean);

  const all = [];
  const seen = new Set();
  const skipped = [];
  for (const site of sites) {
    const r = runOne(args.query, site, args.n, args.cdp);
    if (!r.ok) {
      skipped.push({ site, reason: r.reason || "failed", search_url: r.searchUrl || "" });
      continue;
    }
    for (const it of r.results) {
      const key = `${it.site}|${it.page_url}|${it.image_url}`;
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(it);
    }
  }

  const outPath = path.resolve(process.cwd(), args.out);
  ensureDir(path.dirname(outPath));

  const header = "site,name,page_url,image_url\n";
  const lines = all.map(r => [r.site, r.name, r.page_url, r.image_url].map(csvEscape).join(",")).join("\n");
  fs.writeFileSync(outPath, header + (lines ? lines + "\n" : ""), "utf8");
  console.log(`Wrote: ${outPath}`);

  const skippedPath = outPath.replace(/\.csv$/i, "") + ".skipped.csv";
  const sHeader = "site,search_url,reason\n";
  const sLines = skipped.map(r => [r.site, r.search_url, r.reason].map(csvEscape).join(",")).join("\n");
  fs.writeFileSync(skippedPath, sHeader + (sLines ? sLines + "\n" : ""), "utf8");
  console.log(`Wrote: ${skippedPath}`);
}

main();
