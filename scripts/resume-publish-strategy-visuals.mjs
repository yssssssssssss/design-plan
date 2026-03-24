#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readJson, writeJson, ensureDir, readCsv } from './lib/design-plan-utils.mjs';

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

function buildMotionBadgeText(query = '', title = '') {
  const text = `${query} ${title}`;
  if (/双11|11\.11/.test(text)) return '双11加码';
  if (/618/.test(text)) return '618限时';
  if (/开工/.test(text)) return '开工福利';
  if (/情人/.test(text)) return '限定礼遇';
  if (/中秋/.test(text)) return '中秋礼遇';
  return '限时优惠';
}
function buildMotionCtaText(query = '', title = '') {
  const text = `${query} ${title}`;
  if (/双11|618|大促|购物节/.test(text)) return '立即抢购';
  if (/海报|设计|灵感/.test(text)) return '查看方案';
  return '立即查看';
}
function buildMotionAccent(query = '', title = '') {
  const text = `${query} ${title}`;
  if (/双11|11\.11|大促|购物节/.test(text)) return '#D92D20';
  if (/618/.test(text)) return '#C62828';
  if (/中秋/.test(text)) return '#C84A3A';
  if (/情人/.test(text)) return '#D14B7A';
  return '#4666A8';
}
function inferMotionDemandProfile(query = '', brief = {}) {
  const text = [query, brief?.title || '', brief?.philosophy || '', brief?.strategy?.scenarioFocus || '', brief?.strategy?.copyTone || ''].join(' ');
  const needs = [];
  if (/618|双11|大促|促销|转化|利益点|cta|抢购/i.test(text)) needs.push('强化转化信息捕捉');
  if (/情人|浪漫|礼赠|告白/i.test(text)) needs.push('强化情绪氛围表达');
  if (/中秋|团圆|月|桂花/i.test(text)) needs.push('强化节日意象氛围');
  if (/年轻|活力|潮流|快节奏/i.test(text)) needs.push('强化节奏感与视觉记忆点');
  if (!needs.length) needs.push('强化主题识别与信息传达');
  return needs;
}
function buildMotionIntent(query = '', brief = {}) {
  const needs = inferMotionDemandProfile(query, brief);
  return {
    userDemand: needs.join('、'),
    summary: `用户当前更关注：${needs.join('、')}。`,
    expressionGoals: ['让用户先感知主题氛围', '再按优先级读取利益点与行动信息', '保证动态存在但不破坏可读性'],
    constraints: ['首屏信息必须可读', '动效节奏不能压过主标题与利益点', '默认输出为网页可播放的轻量动效预览'],
  };
}
function buildMotionSolution(query = '', brief = {}, generated = []) {
  const needs = inferMotionDemandProfile(query, brief);
  return {
    recommendedApproach: needs.includes('强化转化信息捕捉')
      ? '先做主题氛围建立，再用 CTA / 价格利益点做二段强调。'
      : '先用氛围型主视觉建立情绪，再用低频辅助动效维持节奏。',
    summary: `针对“${needs.join('、')}”，当前采用“氛围建立 + 重点强化”的组合式动效方案。`,
    principles: ['主视觉先建立情绪锚点', '次级元素用低频循环增强记忆', 'CTA/利益点在阅读顺序上后置强调'],
    scenePlan: generated.map((item) => ({ name: item.name, type: item.type, scene: item.scene, why: item.purpose })),
  };
}
function inferMotionType(text = '') {
  const value = String(text || '').toLowerCase();
  if (/灯笼|摆动|轻摆/.test(text)) return 'lantern-swing';
  if (/角标|弹出|弹入|红包/.test(text)) return 'badge-pop';
  if (/礼盒|开盒|开启|揭示/.test(text)) return 'gift-open';
  if (/月晕|扩散|呼吸|光感|波纹/.test(text)) return 'moon-halo';
  if (/浮动|漂移|漂浮/.test(text)) return 'orb-float';
  if (/按钮|cta|进场|渐进|渐显|强调/.test(value + text)) return 'cta-emphasis';
  return 'generic-motion';
}
function buildGeneratedMotionItem(text = '', query = '', title = '', index = 0) {
  const type = inferMotionType(text);
  if (type === 'cta-emphasis') {
    return {
      type,
      name: '优惠信息与 CTA 强调进场',
      scene: '价格利益点与行动按钮区',
      layers: ['优惠标签快速淡入上移', '按钮轻微放大后稳定', '价格/利益点按阅读顺序依次出现'],
      timeline: '0-220ms 利益点进场，220-480ms CTA 完成强调并稳定停留',
      durationMs: 480,
      easing: 'easeOutBack',
      purpose: '把节庆氛围顺畅过渡到转化动作，确保用户先感知主题，再捕捉利益点。',
      config: { badgeText: buildMotionBadgeText(query, title), ctaText: buildMotionCtaText(query, title), accent: buildMotionAccent(query, title) },
      compiled: { status: 'compiled', renderer: 'design-plan-css-motion-v1', output: 'browser-preview', componentType: type, loop: true },
    };
  }
  return {
    type,
    name: `动效提案 ${index + 1}`,
    scene: '海报/首屏主要信息区域',
    layers: [text || '轻量动效增强信息层级'],
    timeline: '按阅读顺序做轻量进场与循环强调',
    durationMs: 1200,
    easing: 'easeInOutCubic',
    purpose: '在不破坏可读性的前提下，用动态节奏强化主题识别与信息传达。',
    config: { query, title },
    compiled: { status: 'compiled', renderer: 'design-plan-css-motion-v1', output: 'browser-preview', componentType: type, loop: true },
  };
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
  const generatedMotion = motionTexts.map((text, index) => buildGeneratedMotionItem(text, meta?.query, brief?.title, index));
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
      intent: motionIntent,
      solution: motionSolution,
      compiled: {
        status: 'compiled',
        engine: 'design-plan-css-motion-v1',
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
