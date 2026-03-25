#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readJson, writeJson, ensureDir, readCsv } from './lib/design-plan-utils.mjs';
import { buildMotionGenerationContext, buildMotionIntent, buildMotionScenes, buildMotionSolution } from './lib/motion-strategy.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, '..');
const moodboardDir = path.join(skillDir, 'moodboard_2026');
const STRATEGY_VISUAL_SITE_IDS = ['dribbble', 'pinterest', 'pexels', 'unsplash'];

function usage(code = 0) {
  console.log('Usage: node skills/design-plan/scripts/resume-publish-strategy-visuals.mjs --run-id <runId> [--driver cdp|agent|user|chrome-relay] [--cdp http://127.0.0.1:18800]');
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  const args = { runId: '', driver: 'cdp', cdp: 'http://127.0.0.1:18800' };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--run-id') args.runId = String(rest[++i] || '');
    else if (a === '--driver') args.driver = String(rest[++i] || 'cdp');
    else if (a === '--cdp') args.cdp = String(rest[++i] || 'http://127.0.0.1:18800');
    else if (a === '--help' || a === '-h') usage(0);
  }
  if (!args.runId) usage(1);
  return args;
}

function execNode(scriptPath, args) {
  execFileSync('node', [scriptPath, ...args], { stdio: 'inherit' });
}

function loadSiteLabelMap() {
  try {
    const sitesConfig = JSON.parse(fs.readFileSync(path.join(skillDir, 'scripts', 'sites.json'), 'utf8'));
    const entries = Object.entries(sitesConfig?.sites || {});
    return Object.fromEntries(entries.map(([id, site]) => [id, site?.name || id]));
  } catch {
    return {};
  }
}

function buildModuleQuery(baseQuery = '', moduleId = 'shape', brief = {}) {
  const q = String(baseQuery || brief?.title || '设计灵感').trim();
  if (moduleId === 'shape') return `${q} 图形 版式 数字 构图 海报`;
  return `${q} 光影 质感 发光 材质 氛围 海报`;
}

function runStrategyVisualScrape({ runId, moduleId, query, driver, cdp }) {
  const baseDir = path.join(skillDir, 'history', runId, 'strategy-visuals', moduleId);
  const outCsv = path.join(baseDir, 'results.csv');
  const skippedCsv = path.join(baseDir, 'skipped.csv');
  const shotsDir = path.join(baseDir, 'screenshots');
  ensureDir(baseDir);
  if (driver === 'cdp') {
    const cdpScript = path.join(skillDir, 'scripts', 'scrape-cdp-screenshot.mjs');
    execNode(cdpScript, [query, '--cdp', cdp, '--sites', STRATEGY_VISUAL_SITE_IDS.join(','), '--out', outCsv, '--skipped', skippedCsv, '--screenshots', shotsDir]);
  } else if (driver === 'user' || driver === 'chrome-relay') {
    const browserScript = path.join(skillDir, 'scripts', 'scrape-openclaw-browser.mjs');
    execNode(browserScript, [query, '--profile', driver, '--sites', STRATEGY_VISUAL_SITE_IDS.join(','), '--out', outCsv, '--skipped', skippedCsv, '--screenshots', shotsDir]);
  } else {
    const runScript = path.join(skillDir, 'scripts', 'run.mjs');
    execNode(runScript, [query, '--n', '3', '--sites', STRATEGY_VISUAL_SITE_IDS.join(','), '--out', outCsv, '--skipped', skippedCsv, '--screenshots', shotsDir]);
  }
  return { query, results: readCsv(outCsv), skipped: readCsv(skippedCsv) };
}

function buildModuleWebList({ runId, moduleId, query, note, scrape, siteLabels }) {
  return STRATEGY_VISUAL_SITE_IDS.map((siteId) => {
    const resultRow = (scrape?.results || []).find((row) => {
      const siteName = String(row?.site || '').trim();
      return siteName === (siteLabels[siteId] || siteId) || siteName.toLowerCase().includes(siteId);
    });
    const skippedRow = (scrape?.skipped || []).find((row) => {
      const siteName = String(row?.site || '').trim();
      return siteName === (siteLabels[siteId] || siteId) || siteName.toLowerCase().includes(siteId);
    });
    const shots = [1, 2, 3]
      .map((index) => ({ index, rel: `/history/${encodeURIComponent(runId)}/strategy-visuals/${moduleId}/screenshots/${siteId}.search-${index}.png` }))
      .filter(({ rel }) => fs.existsSync(path.join(skillDir, 'history', runId, 'strategy-visuals', moduleId, rel.replace(`/history/${encodeURIComponent(runId)}/strategy-visuals/${moduleId}/`, ''))));
    return {
      siteId,
      site: siteLabels[siteId] || siteId,
      source: siteLabels[siteId] || siteId,
      query,
      note,
      pageUrl: resultRow?.page_url || skippedRow?.search_url || '',
      shots: shots.map((item) => item.rel),
      screenIndexes: shots.map((item) => item.index),
      status: resultRow ? 'ok' : (skippedRow ? 'skipped' : 'missing'),
      reason: skippedRow?.reason || '',
    };
  });
}
function pickRepresentativeShots(webList = [], limit = 3) {
  const okShots = webList.filter((item) => item?.status === 'ok' && Array.isArray(item?.shots) && item.shots.length)
    .flatMap((item) => item.shots.map((shot, index) => ({ shot, screenIndex: item.screenIndexes?.[index] || index + 1 })));
  const fallbackShots = webList.filter((item) => Array.isArray(item?.shots) && item.shots.length)
    .flatMap((item) => item.shots.map((shot, index) => ({ shot, screenIndex: item.screenIndexes?.[index] || index + 1 })));
  const picked = (okShots.length ? okShots : fallbackShots).slice(0, limit);
  return { shots: picked.map((item) => item.shot), screenIndexes: picked.map((item) => item.screenIndex) };
}

function buildStrategyVisuals({ runId, meta, brief, moduleSearches = {} }) {
  const siteLabels = loadSiteLabelMap();
  const shapeQuery = moduleSearches?.shape?.query || buildModuleQuery(meta?.query, 'shape', brief);
  const materialQuery = moduleSearches?.material?.query || buildModuleQuery(meta?.query, 'material', brief);
  const motionTexts = Array.isArray(brief?.strategy?.motion) ? brief.strategy.motion.filter(Boolean) : [];
  const shapeNote = brief?.strategy?.shapeLanguage || '从独立检索结果中提炼图形组织、版式骨架与主视觉符号。';
  const materialNote = brief?.strategy?.materialLight || '从独立检索结果中观察材质、光感、氛围照明与高亮关系。';
  const shapeWebList = buildModuleWebList({ runId, moduleId: 'shape', query: shapeQuery, note: shapeNote, scrape: moduleSearches?.shape, siteLabels });
  const materialWebList = buildModuleWebList({ runId, moduleId: 'material', query: materialQuery, note: materialNote, scrape: moduleSearches?.material, siteLabels });
  const shapePreview = pickRepresentativeShots(shapeWebList, 3);
  const materialPreview = pickRepresentativeShots(materialWebList, 3);
  const generatedMotion = buildMotionScenes(meta?.query, brief, brief?.title, motionTexts);
  const motionContext = buildMotionGenerationContext(meta?.query, brief, brief?.title);
  const motionIntent = buildMotionIntent(meta?.query, brief);
  const motionSolution = buildMotionSolution(meta?.query, brief, generatedMotion);
  return {
    runId,
    updatedAt: meta?.createdAt || new Date().toISOString(),
    referenceLayout: {
      title: brief?.title || meta?.query || 'Design Plan Strategy Visuals',
      description: `基于当前“${meta?.query || brief?.title || runId}” run 的真实检索截图，并结合本次 brief 自动生成图形、材质与动效策略视觉板。`,
    },
    shapeLanguage: {
      query: shapeQuery,
      source: STRATEGY_VISUAL_SITE_IDS.map((siteId) => siteLabels[siteId] || siteId).join(' / '),
      shots: shapePreview.shots,
      note: shapeNote,
      screenIndexes: shapePreview.screenIndexes,
      webList: shapeWebList,
    },
    materialLight: {
      query: materialQuery,
      source: STRATEGY_VISUAL_SITE_IDS.map((siteId) => siteLabels[siteId] || siteId).join(' / '),
      shots: materialPreview.shots,
      note: materialNote,
      screenIndexes: materialPreview.screenIndexes,
      webList: materialWebList,
    },
    motion: {
      prompt: `基于用户需求“${meta?.query || brief?.title || runId}”与当前 brief 动效策略，生成一组更贴近当前 run 的结构化动效方案。`,
      specs: motionContext?.specBundle?.applied || [],
      projectConfig: motionContext?.specBundle?.projectConfig || {},
      registry: motionContext?.enhancement?.registry || {},
      enhancement: {
        enhancersApplied: motionContext?.enhancement?.appliedEnhancers || [],
        skillsAdapter: motionContext?.enhancement?.skillsAdapter || {},
        reviewNotes: motionContext?.enhancement?.reviewNotes || [],
        directives: motionContext?.enhancement?.directives || {},
      },
      intent: motionIntent,
      solution: motionSolution,
      compiled: {
        status: 'compiled',
        engine: 'design-plan-css-motion-v2',
        generatedAt: new Date().toISOString(),
        scenes: generatedMotion,
      },
      generated: generatedMotion,
    },
  };
}

function publishRun({ runId, historyDir }) {
  const publicHistory = path.join(moodboardDir, 'client', 'public', 'history', runId);
  ensureDir(publicHistory);
  for (const name of ['results.json', 'skipped.json', 'meta.json', 'brief.json', 'analysis-preflight.json', 'typography-art.json', 'strategy-visuals.json']) {
    const src = path.join(historyDir, name);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(publicHistory, name));
  }
  const shotsSrc = path.join(historyDir, 'screenshots');
  if (fs.existsSync(shotsSrc)) {
    const shotsDst = path.join(publicHistory, 'screenshots');
    ensureDir(shotsDst);
    for (const name of fs.readdirSync(shotsSrc)) {
      const src = path.join(shotsSrc, name);
      const dst = path.join(shotsDst, name);
      if (fs.statSync(src).isFile()) fs.copyFileSync(src, dst);
    }
  }
  const strategyVisualsDir = path.join(historyDir, 'strategy-visuals');
  if (fs.existsSync(strategyVisualsDir)) {
    const publicStrategyDir = path.join(publicHistory, 'strategy-visuals');
    ensureDir(publicStrategyDir);
    for (const moduleName of fs.readdirSync(strategyVisualsDir)) {
      const moduleSrcDir = path.join(strategyVisualsDir, moduleName);
      if (!fs.statSync(moduleSrcDir).isDirectory()) continue;
      const moduleDstDir = path.join(publicStrategyDir, moduleName);
      ensureDir(moduleDstDir);
      for (const name of fs.readdirSync(moduleSrcDir)) {
        const src = path.join(moduleSrcDir, name);
        const dst = path.join(moduleDstDir, name);
        if (fs.statSync(src).isFile()) {
          fs.copyFileSync(src, dst);
          continue;
        }
        if (name === 'screenshots' && fs.statSync(src).isDirectory()) {
          const shotsDst = path.join(moduleDstDir, name);
          ensureDir(shotsDst);
          for (const shotName of fs.readdirSync(src)) {
            const shotSrc = path.join(src, shotName);
            const shotDst = path.join(shotsDst, shotName);
            if (fs.statSync(shotSrc).isFile()) fs.copyFileSync(shotSrc, shotDst);
          }
        }
      }
    }
  }
  const latestDir = path.join(moodboardDir, 'client', 'public', 'design-plan');
  ensureDir(latestDir);
  const meta = readJson(path.join(historyDir, 'meta.json'), {});
  writeJson(path.join(latestDir, 'latest.json'), { runId, updatedAt: meta.createdAt || new Date().toISOString() });
  updateHistoryIndex({ skillDir, moodboardDir });
}

const args = parseArgs(process.argv);
const historyDir = path.join(skillDir, 'history', args.runId);
const context = readJson(path.join(historyDir, 'context.json'));
let meta = readJson(path.join(historyDir, 'meta.json'));
const brief = readJson(path.join(historyDir, 'brief.json'));
const results = readCsv(path.join(historyDir, 'results.csv'));
const skipped = readCsv(path.join(historyDir, 'skipped.csv'));
if (!meta) {
  meta = {
    runId: args.runId,
    query: context?.query || brief?.title || args.runId,
    n: context?.n || 3,
    sites: Array.isArray(context?.sites) ? context.sites : [],
    createdAt: fs.statSync(historyDir).mtime.toISOString(),
    counts: { results: results.length, skipped: skipped.length },
    driver: args.driver,
  };
  writeJson(path.join(historyDir, 'meta.json'), meta);
}
if (!brief) throw new Error(`Missing brief.json for ${args.runId}`);
writeJson(path.join(historyDir, 'results.json'), results);
writeJson(path.join(historyDir, 'skipped.json'), skipped);
const moduleSearches = {
  shape: runStrategyVisualScrape({ runId: args.runId, moduleId: 'shape', query: buildModuleQuery(meta.query, 'shape', brief), driver: args.driver, cdp: args.cdp }),
  material: runStrategyVisualScrape({ runId: args.runId, moduleId: 'material', query: buildModuleQuery(meta.query, 'material', brief), driver: args.driver, cdp: args.cdp }),
};
const strategyVisuals = buildStrategyVisuals({ runId: args.runId, meta, brief, moduleSearches });
const typographyArtPath = path.join(historyDir, 'typography-art.json');
if (!fs.existsSync(typographyArtPath)) writeJson(typographyArtPath, { prompt: null, generatedAt: new Date().toISOString(), title: brief?.title || meta.query, query: meta.query, models: [] });
writeJson(path.join(historyDir, 'strategy-visuals.json'), strategyVisuals);
publishRun({ runId: args.runId, historyDir });
console.log(`\n[resume-publish] published ${args.runId}`);
console.log(`Open: http://127.0.0.1:5177/?run=${encodeURIComponent(args.runId)}`);
