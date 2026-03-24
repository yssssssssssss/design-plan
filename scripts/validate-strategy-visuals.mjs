#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, '..');
const STRATEGY_VISUAL_SITE_IDS = ['dribbble', 'pinterest', 'pexels', 'unsplash'];

function usage(code = 0) {
  console.log('Usage: node skills/design-plan/scripts/validate-strategy-visuals.mjs "<query>" [--driver cdp|agent|user|chrome-relay] [--cdp http://127.0.0.1:18800] [--run-id existingRunId]');
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  const args = { query: rest[0], driver: 'cdp', cdp: 'http://127.0.0.1:18800', runId: null };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--driver') args.driver = String(rest[++i]);
    else if (a === '--cdp') args.cdp = String(rest[++i]);
    else if (a === '--run-id') args.runId = String(rest[++i]);
    else if (a === '--help' || a === '-h') usage(0);
  }
  return args;
}

function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }
function readJson(p, fallback = null) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; } }
function readCsv(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const header = lines[0].split(',');
  const rows = [];
  for (const line of lines.slice(1)) {
    const cols = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === ',') { cols.push(cur); cur = ''; }
        else if (ch === '"') inQ = true;
        else cur += ch;
      }
    }
    cols.push(cur);
    const obj = {};
    header.forEach((h, idx) => (obj[h] = cols[idx] ?? ''));
    rows.push(obj);
  }
  return rows;
}
function writeJson(p, data) { fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8'); }
function loadSiteLabelMap() {
  const sitesConfig = readJson(path.join(skillDir, 'scripts', 'sites.json'), {});
  return Object.fromEntries(Object.entries(sitesConfig?.sites || {}).map(([id, site]) => [id, site?.name || id]));
}
function slugify(q) {
  return q.trim().toLowerCase().replace(/['"`]/g, '').replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '').replace(/-+/g, '-');
}
function nowRunId(query) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const ts = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  return `${ts}_${slugify(query).slice(0,60) || 'query'}_sv`;
}
function execNode(scriptPath, args) { execFileSync('node', [scriptPath, ...args], { stdio: 'inherit' }); }
function buildModuleQuery(baseQuery = '', moduleId = 'shape') {
  const q = String(baseQuery || '设计灵感').trim();
  return moduleId === 'shape' ? `${q} 图形 版式 数字 构图 海报` : `${q} 光影 质感 发光 材质 氛围 海报`;
}
function runModuleScrape({ runId, moduleId, query, driver, cdp }) {
  const baseDir = path.join(skillDir, 'history', runId, 'strategy-visuals', moduleId);
  const outCsv = path.join(baseDir, 'results.csv');
  const skippedCsv = path.join(baseDir, 'skipped.csv');
  const shotsDir = path.join(baseDir, 'screenshots');
  ensureDir(baseDir);
  if (driver === 'cdp') {
    execNode(path.join(skillDir, 'scripts', 'scrape-cdp-screenshot.mjs'), [query, '--cdp', cdp, '--sites', STRATEGY_VISUAL_SITE_IDS.join(','), '--out', outCsv, '--skipped', skippedCsv, '--screenshots', shotsDir]);
  } else {
    execNode(path.join(skillDir, 'scripts', 'run.mjs'), [query, '--n', '3', '--sites', STRATEGY_VISUAL_SITE_IDS.join(','), '--out', outCsv, '--skipped', skippedCsv, '--screenshots', shotsDir]);
  }
  return { query, results: readCsv(outCsv), skipped: readCsv(skippedCsv) };
}
function buildModuleWebList({ runId, moduleId, query, note, scrape, siteLabels }) {
  return STRATEGY_VISUAL_SITE_IDS.map((siteId) => {
    const label = siteLabels[siteId] || siteId;
    const resultRow = (scrape?.results || []).find((row) => String(row?.site || '').trim() === label || String(row?.site || '').toLowerCase().includes(siteId));
    const skippedRow = (scrape?.skipped || []).find((row) => String(row?.site || '').trim() === label || String(row?.site || '').toLowerCase().includes(siteId));
    const shots = [1,2,3].filter((i) => fs.existsSync(path.join(skillDir, 'history', runId, 'strategy-visuals', moduleId, 'screenshots', `${siteId}.search-${i}.png`)));
    return {
      siteId,
      site: label,
      source: label,
      query,
      note,
      pageUrl: resultRow?.page_url || skippedRow?.search_url || '',
      shots: shots.map((i) => `/history/${encodeURIComponent(runId)}/strategy-visuals/${moduleId}/screenshots/${siteId}.search-${i}.png`),
      screenIndexes: shots,
      status: resultRow ? 'ok' : (skippedRow ? 'skipped' : 'missing'),
      reason: skippedRow?.reason || '',
    };
  });
}

const args = parseArgs(process.argv);
const runId = args.runId || nowRunId(args.query);
const historyDir = path.join(skillDir, 'history', runId);
ensureDir(historyDir);
const brief = readJson(path.join(historyDir, 'brief.json'), {
  title: args.query,
  strategy: {
    shapeLanguage: '独立验证图形形态语言取材链路。',
    materialLight: '独立验证质感材质光影取材链路。',
    motion: []
  }
});
const siteLabels = loadSiteLabelMap();
const shapeQuery = buildModuleQuery(args.query, 'shape');
const materialQuery = buildModuleQuery(args.query, 'material');
const moduleSearches = {
  shape: runModuleScrape({ runId, moduleId: 'shape', query: shapeQuery, driver: args.driver, cdp: args.cdp }),
  material: runModuleScrape({ runId, moduleId: 'material', query: materialQuery, driver: args.driver, cdp: args.cdp }),
};
const strategyVisuals = {
  runId,
  updatedAt: new Date().toISOString(),
  referenceLayout: {
    title: brief?.title || args.query,
    description: `独立验证图形/材质模块 web list：${args.query}`,
  },
  shapeLanguage: {
    query: shapeQuery,
    source: STRATEGY_VISUAL_SITE_IDS.map((id) => siteLabels[id] || id).join(' / '),
    note: brief?.strategy?.shapeLanguage || '独立验证图形形态语言取材链路。',
    webList: buildModuleWebList({ runId, moduleId: 'shape', query: shapeQuery, note: brief?.strategy?.shapeLanguage || '', scrape: moduleSearches.shape, siteLabels }),
  },
  materialLight: {
    query: materialQuery,
    source: STRATEGY_VISUAL_SITE_IDS.map((id) => siteLabels[id] || id).join(' / '),
    note: brief?.strategy?.materialLight || '独立验证质感材质光影取材链路。',
    webList: buildModuleWebList({ runId, moduleId: 'material', query: materialQuery, note: brief?.strategy?.materialLight || '', scrape: moduleSearches.material, siteLabels }),
  },
  motion: {
    prompt: 'validation-only',
    intent: { userDemand: '', summary: '', expressionGoals: [], constraints: [] },
    solution: { recommendedApproach: '', summary: '', principles: [], scenePlan: [] },
    compiled: { status: 'compiled', engine: 'design-plan-css-motion-v1', generatedAt: new Date().toISOString(), scenes: [] },
    generated: [],
  },
};
writeJson(path.join(historyDir, 'strategy-visuals.validation.json'), strategyVisuals);
console.log(`\n[validate-strategy-visuals] wrote ${path.join(historyDir, 'strategy-visuals.validation.json')}`);
console.log(`[validate-strategy-visuals] runId=${runId}`);
