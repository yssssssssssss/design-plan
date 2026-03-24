#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildAnalysisContext } from "./build-context.mjs";
import { runAnalysisPipeline } from "./run-analysis-pipeline.mjs";
import { synthesizeBrief } from "./synthesize-brief.mjs";
import { ensureDir, readCsv, writeJson } from "./lib/design-plan-utils.mjs";
import { updateHistoryIndex } from "./lib/history-index.mjs";
import { exportThemeTokensForRun } from "./lib/theme-token-export.mjs";
import { loadAnalysisModelConfig } from "./lib/brief-model.mjs";
import { getImageApiConfig, getRuntimeConfig } from "./lib/runtime-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, "..");
const moodboardDir = path.join(skillDir, "moodboard_2026");

function usage(code = 0) {
  console.log(
    `Usage:\n  node skills/design-plan/scripts/build-moodboard.mjs "<query>" [--n 3] [--sites a,b,c] [--interactive] [--driver playwright|agent|cdp|user|chrome-relay] [--cdp http://127.0.0.1:9222]`
  );
  process.exit(code);
}

function parseArgs(argv) {
  const rest = argv.slice(2);
  if (!rest.length) usage(1);
  const runtime = getRuntimeConfig(skillDir);
  const args = {
    query: rest[0],
    n: 3,
    sites: null,
    interactive: false,
    driver: runtime.browser.defaultDriver || "playwright",
    cdp: runtime.browser.cdpUrl || "http://127.0.0.1:9222",
  };
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--n") args.n = Number(rest[++i]);
    else if (a === "--sites") args.sites = String(rest[++i]);
    else if (a === "--interactive") args.interactive = true;
    else if (a === "--driver") args.driver = String(rest[++i]);
    else if (a === "--cdp") args.cdp = String(rest[++i]);
    else if (a === "--help" || a === "-h") usage(0);
  }
  return args;
}

function nowRunId(query) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const ts = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  const keyword = query.trim().toLowerCase().replace(/['"`]/g, "").replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "query";
  const code = crypto.createHash("sha1").update(query).digest("hex").slice(0, 6);
  return `${ts}_${keyword}_${code}`;
}

function execNode(scriptPath, args) {
  execFileSync("node", [scriptPath, ...args], { stdio: "inherit" });
}

function loadDefaultSiteIds() {
  try {
    const conf = JSON.parse(fs.readFileSync(path.join(skillDir, "scripts", "sites.json"), "utf8"));
    return Array.isArray(conf?.defaultSites) ? conf.defaultSites : null;
  } catch {
    return null;
  }
}

function analysisPreflight() {
  try {
    const cfg = loadAnalysisModelConfig();
    return { enabled: true, ok: true, provider: cfg.providerName, modelId: cfg.modelId, reason: "analysis-ready" };
  } catch (error) {
    return { enabled: false, ok: false, provider: null, modelId: null, reason: String(error?.message || error) };
  }
}

function makePreflightBrief(context, preflight) {
  return {
    title: context.nodeName,
    philosophy: "分析链路因 preflight 未通过而跳过，当前结果仅包含截图证据与基础上下文。",
    keywords: [context.nodeName],
    strategy: {
      coreMindset: "analysis-skipped",
      visualTone: "等待分析模型可用后生成",
      shapeLanguage: "等待分析模型可用后生成",
      materialLight: "等待分析模型可用后生成",
      motion: ["等待分析模型可用后生成"],
      copyTone: "等待分析模型可用后生成",
      typographyLayout: "等待分析模型可用后生成",
      scenarioFocus: "当前为截图型证据产物，未生成正式策略结论",
      enKeywords: [],
    },
    analysisProcess: { festivalTraits: [], audience: [], commerceStrategy: [], colorReasoning: [], typographyReasoning: [], evidenceFromAssets: [] },
    paletteOptions: [],
    selectedPaletteId: "preflight",
    palette: {
      systemName: "Preflight Theme",
      designIntent: "分析模型未就绪，未生成正式色彩系统。",
      colorIntent: { moods: [], brandSignals: [], direction: "analysis-skipped" },
      seedColor: { name: "Fallback Blue", hex: "#4666A8", oklch: "", reason: "Preflight fallback" },
      themeModel: { method: "preflight-fallback", accessibility: "not-evaluated" },
      rolePalettes: [], lightScheme: {}, darkScheme: {}, cssVariables: {},
    },
    typography: { pairing: "system-ui", heading: { family: "system-ui", weights: [] }, body: { family: "system-ui", weights: [] }, googleFontsUrl: "", options: [] },
    _warning: "Analysis skipped by preflight",
    _analysisPreflight: preflight,
  };
}

function buildMotionBadgeText(query = "", title = "") {
  const text = `${query} ${title}`;
  if (/双11|11\.11/.test(text)) return "双11加码";
  if (/618/.test(text)) return "618限时";
  if (/开工/.test(text)) return "开工福利";
  if (/情人/.test(text)) return "限定礼遇";
  if (/中秋/.test(text)) return "中秋礼遇";
  return "限时优惠";
}

function buildMotionCtaText(query = "", title = "") {
  const text = `${query} ${title}`;
  if (/双11|618|大促|购物节/.test(text)) return "立即抢购";
  if (/海报|设计|灵感/.test(text)) return "查看方案";
  return "立即查看";
}

function buildMotionAccent(query = "", title = "") {
  const text = `${query} ${title}`;
  if (/双11|11\.11|大促|购物节/.test(text)) return "#D92D20";
  if (/618/.test(text)) return "#C62828";
  if (/中秋/.test(text)) return "#C84A3A";
  if (/情人/.test(text)) return "#D14B7A";
  return "#4666A8";
}

function inferMotionDemandProfile(query = "", brief = {}) {
  const text = [query, brief?.title || "", brief?.philosophy || "", brief?.strategy?.scenarioFocus || "", brief?.strategy?.copyTone || ""].join(" ");
  const needs = [];
  if (/618|双11|大促|促销|转化|利益点|cta|抢购/i.test(text)) needs.push("强化转化信息捕捉");
  if (/情人|浪漫|礼赠|告白/i.test(text)) needs.push("强化情绪氛围表达");
  if (/中秋|团圆|月|桂花/i.test(text)) needs.push("强化节日意象氛围");
  if (/年轻|活力|潮流|快节奏/i.test(text)) needs.push("强化节奏感与视觉记忆点");
  if (!needs.length) needs.push("强化主题识别与信息传达");
  return needs;
}

function buildMotionIntent(query = "", brief = {}) {
  const needs = inferMotionDemandProfile(query, brief);
  return {
    userDemand: needs.join("、"),
    summary: `用户当前更关注：${needs.join("、")}。`,
    expressionGoals: [
      "让用户先感知主题氛围",
      "再按优先级读取利益点与行动信息",
      "保证动态存在但不破坏可读性",
    ],
    constraints: [
      "首屏信息必须可读",
      "动效节奏不能压过主标题与利益点",
      "默认输出为网页可播放的轻量动效预览",
    ],
  };
}

function buildMotionSolution(query = "", brief = {}, generated = []) {
  const needs = inferMotionDemandProfile(query, brief);
  const scenePlan = generated.map((item) => ({
    name: item.name,
    type: item.type,
    scene: item.scene,
    why: item.purpose,
  }));
  return {
    recommendedApproach: needs.includes("强化转化信息捕捉")
      ? "先做主题氛围建立，再用 CTA / 价格利益点做二段强调。"
      : "先用氛围型主视觉建立情绪，再用低频辅助动效维持节奏。",
    summary: `针对“${needs.join("、")}”，当前采用“氛围建立 + 重点强化”的组合式动效方案。`,
    principles: [
      "主视觉先建立情绪锚点",
      "次级元素用低频循环增强记忆",
      "CTA/利益点在阅读顺序上后置强调",
    ],
    scenePlan,
  };
}

function pickRepresentativeShots(webList = [], limit = 3) {
  const okShots = webList.filter((item) => item?.status === "ok" && Array.isArray(item?.shots) && item.shots.length)
    .flatMap((item) => item.shots.map((shot, index) => ({ shot, screenIndex: item.screenIndexes?.[index] || index + 1 })));
  const fallbackShots = webList.filter((item) => Array.isArray(item?.shots) && item.shots.length)
    .flatMap((item) => item.shots.map((shot, index) => ({ shot, screenIndex: item.screenIndexes?.[index] || index + 1 })));
  const picked = (okShots.length ? okShots : fallbackShots).slice(0, limit);
  return {
    shots: picked.map((item) => item.shot),
    screenIndexes: picked.map((item) => item.screenIndex),
  };
}

function inferMotionType(text = "") {
  const value = String(text || "").toLowerCase();
  if (/灯笼|摆动|轻摆/.test(text)) return "lantern-swing";
  if (/角标|弹出|弹入|红包/.test(text)) return "badge-pop";
  if (/礼盒|开盒|开启|揭示/.test(text)) return "gift-open";
  if (/月晕|扩散|呼吸|光感|波纹/.test(text)) return "moon-halo";
  if (/浮动|漂移|漂浮/.test(text)) return "orb-float";
  if (/按钮|cta|进场|渐进|渐显|强调/.test(value + text)) return "cta-emphasis";
  return "generic-motion";
}

function buildGeneratedMotionItem(text = "", query = "", title = "", index = 0) {
  const type = inferMotionType(text);
  if (type === "moon-halo") {
    return {
      type,
      name: "月晕呼吸扩散",
      scene: "首屏主视觉与圆月背景区",
      layers: ["圆月主体缓慢呼吸", "外圈月晕低频扩散", "暖金高光轻微明暗变化"],
      timeline: "0-600ms 建立主视觉，600ms 后进入低频循环呼吸与月晕扩散",
      durationMs: 2800,
      easing: "easeInOutSine",
      purpose: "把中秋核心意象直接做成可感知的氛围锚点，优先建立团圆与月夜情绪。",
      config: { headline: title || query || "中秋主题", glowColor: "rgba(246,211,109,0.30)", moonColor: "#F6D36D", haloScale: 1.85 },
      compiled: { status: "compiled", renderer: "design-plan-css-motion-v1", output: "browser-preview", componentType: type, loop: true },
    };
  }
  if (type === "orb-float") {
    return {
      type,
      name: "团圆圆形元素浮动",
      scene: "辅助图形与赏月氛围装饰区",
      layers: ["圆形装饰元素轻微上下浮动", "前后景圆点错位缓动", "背景云雾或光斑保持极低速漂移"],
      timeline: "0-400ms 元素进入定位，400ms 后持续缓慢浮动循环",
      durationMs: 3200,
      easing: "easeInOutSine",
      purpose: "强化圆月与团圆围合感，让版面更有呼吸感，但不抢信息层级。",
      config: { orbitCount: 3, floatOffset: 10, accent: "#CFE6FF" },
      compiled: { status: "compiled", renderer: "design-plan-css-motion-v1", output: "browser-preview", componentType: type, loop: true },
    };
  }
  if (type === "cta-emphasis") {
    return {
      type,
      name: "优惠信息与 CTA 强调进场",
      scene: "价格利益点与行动按钮区",
      layers: ["优惠标签快速淡入上移", "按钮轻微放大后稳定", "价格/利益点按阅读顺序依次出现"],
      timeline: "0-220ms 利益点进场，220-480ms CTA 完成强调并稳定停留",
      durationMs: 480,
      easing: "easeOutBack",
      purpose: "把节庆氛围顺畅过渡到转化动作，确保用户先感知主题，再捕捉利益点。",
      config: { badgeText: buildMotionBadgeText(query, title), ctaText: buildMotionCtaText(query, title), accent: buildMotionAccent(query, title) },
      compiled: { status: "compiled", renderer: "design-plan-css-motion-v1", output: "browser-preview", componentType: type, loop: true },
    };
  }
  return {
    type,
    name: `动效提案 ${index + 1}`,
    scene: "海报/首屏主要信息区域",
    layers: [text || "轻量动效增强信息层级"],
    timeline: "按阅读顺序做轻量进场与循环强调",
    durationMs: 1200,
    easing: "easeInOutCubic",
    purpose: "在不破坏可读性的前提下，用动态节奏强化主题识别与信息传达。",
    config: { query, title },
    compiled: { status: "compiled", renderer: "design-plan-css-motion-v1", output: "browser-preview", componentType: type, loop: true },
  };
}

const STRATEGY_VISUAL_SITE_IDS = ["dribbble", "pinterest", "pexels", "unsplash"];

function buildModuleQuery(baseQuery = "", moduleId = "shape", brief = {}) {
  const q = String(baseQuery || brief?.title || "设计灵感").trim();
  if (moduleId === "shape") {
    return `${q} 图形 版式 数字 构图 海报`;
  }
  return `${q} 光影 质感 发光 材质 氛围 海报`;
}

function loadSiteLabelMap() {
  try {
    const sitesConfig = JSON.parse(fs.readFileSync(path.join(skillDir, "scripts", "sites.json"), "utf8"));
    const entries = Object.entries(sitesConfig?.sites || {});
    return Object.fromEntries(entries.map(([id, site]) => [id, site?.name || id]));
  } catch {
    return {};
  }
}

function runStrategyVisualScrape({ runId, moduleId, query, driver, cdp }) {
  const baseDir = path.join(skillDir, "history", runId, "strategy-visuals", moduleId);
  const outCsv = path.join(baseDir, "results.csv");
  const skippedCsv = path.join(baseDir, "skipped.csv");
  const shotsDir = path.join(baseDir, "screenshots");
  ensureDir(baseDir);

  if (driver === "cdp") {
    const cdpScript = path.join(skillDir, "scripts", "scrape-cdp-screenshot.mjs");
    execNode(cdpScript, [query, "--cdp", cdp, "--sites", STRATEGY_VISUAL_SITE_IDS.join(","), "--out", outCsv, "--skipped", skippedCsv, "--screenshots", shotsDir]);
  } else if (driver === "user" || driver === "chrome-relay") {
    const browserScript = path.join(skillDir, "scripts", "scrape-openclaw-browser.mjs");
    execNode(browserScript, [query, "--profile", driver, "--sites", STRATEGY_VISUAL_SITE_IDS.join(","), "--out", outCsv, "--skipped", skippedCsv, "--screenshots", shotsDir]);
  } else {
    const runScript = path.join(skillDir, "scripts", "run.mjs");
    execNode(runScript, [query, "--n", "3", "--sites", STRATEGY_VISUAL_SITE_IDS.join(","), "--out", outCsv, "--skipped", skippedCsv, "--screenshots", shotsDir]);
  }

  return {
    query,
    results: readCsv(outCsv),
    skipped: readCsv(skippedCsv),
    screenshotDir: shotsDir,
  };
}

function buildModuleWebList({ runId, moduleId, query, note, scrape, siteLabels }) {
  return STRATEGY_VISUAL_SITE_IDS.map((siteId) => {
    const resultRow = (scrape?.results || []).find((row) => {
      const siteName = String(row?.site || "").trim();
      return siteName === (siteLabels[siteId] || siteId) || siteName.toLowerCase().includes(siteId);
    });
    const skippedRow = (scrape?.skipped || []).find((row) => {
      const siteName = String(row?.site || "").trim();
      return siteName === (siteLabels[siteId] || siteId) || siteName.toLowerCase().includes(siteId);
    });
    const shots = [1, 2, 3]
      .map((index) => ({ index, rel: `/history/${encodeURIComponent(runId)}/strategy-visuals/${moduleId}/screenshots/${siteId}.search-${index}.png` }))
      .filter(({ rel }) => fs.existsSync(path.join(skillDir, "history", runId, "strategy-visuals", moduleId, rel.replace(`/history/${encodeURIComponent(runId)}/strategy-visuals/${moduleId}/`, ""))));

    return {
      siteId,
      site: siteLabels[siteId] || siteId,
      source: siteLabels[siteId] || siteId,
      query,
      note,
      pageUrl: resultRow?.page_url || skippedRow?.search_url || "",
      shots: shots.map((item) => item.rel),
      screenIndexes: shots.map((item) => item.index),
      status: resultRow ? "ok" : (skippedRow ? "skipped" : "missing"),
      reason: skippedRow?.reason || "",
    };
  });
}

function buildStrategyVisuals({ runId, meta, brief, moduleSearches = {} }) {
  const siteLabels = loadSiteLabelMap();
  const shapeQuery = moduleSearches?.shape?.query || buildModuleQuery(meta?.query, "shape", brief);
  const materialQuery = moduleSearches?.material?.query || buildModuleQuery(meta?.query, "material", brief);
  const motionTexts = Array.isArray(brief?.strategy?.motion) ? brief.strategy.motion.filter(Boolean) : [];
  const shapeNote = brief?.strategy?.shapeLanguage || "从独立检索结果中提炼图形组织、版式骨架与主视觉符号。";
  const materialNote = brief?.strategy?.materialLight || "从独立检索结果中观察材质、光感、氛围照明与高亮关系。";
  const shapeWebList = buildModuleWebList({ runId, moduleId: "shape", query: shapeQuery, note: shapeNote, scrape: moduleSearches?.shape, siteLabels });
  const materialWebList = buildModuleWebList({ runId, moduleId: "material", query: materialQuery, note: materialNote, scrape: moduleSearches?.material, siteLabels });
  const shapePreview = pickRepresentativeShots(shapeWebList, 3);
  const materialPreview = pickRepresentativeShots(materialWebList, 3);
  const generatedMotion = motionTexts.map((text, index) => buildGeneratedMotionItem(text, meta?.query, brief?.title, index));
  const motionIntent = buildMotionIntent(meta?.query, brief);
  const motionSolution = buildMotionSolution(meta?.query, brief, generatedMotion);
  return {
    runId,
    updatedAt: meta?.createdAt || new Date().toISOString(),
    referenceLayout: {
      title: brief?.title || meta?.query || "Design Plan Strategy Visuals",
      description: `基于当前“${meta?.query || brief?.title || runId}” run 的真实检索截图，并结合本次 brief 自动生成图形、材质与动效策略视觉板。`,
    },
    shapeLanguage: {
      query: shapeQuery,
      source: STRATEGY_VISUAL_SITE_IDS.map((siteId) => siteLabels[siteId] || siteId).join(" / "),
      shots: shapePreview.shots,
      note: shapeNote,
      screenIndexes: shapePreview.screenIndexes,
      webList: shapeWebList,
    },
    materialLight: {
      query: materialQuery,
      source: STRATEGY_VISUAL_SITE_IDS.map((siteId) => siteLabels[siteId] || siteId).join(" / "),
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
        status: "compiled",
        engine: "design-plan-css-motion-v1",
        generatedAt: new Date().toISOString(),
        scenes: generatedMotion,
      },
      generated: generatedMotion,
    },
  };
}

function readSimpleEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    const text = fs.readFileSync(filePath, "utf8");
    const result = {};
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const idx = line.indexOf("=");
      if (idx <= 0) continue;
      result[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
    return result;
  } catch {
    return {};
  }
}

const { GEMINI_API_URL, GEMINI_API_KEY, JIMENG_API_URL, JIMENG_API_KEY } = getImageApiConfig(skillDir);

function ensureDataUrl(imageData, mimeType = "image/jpeg") {
  const trimmed = String(imageData || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `data:${mimeType};base64,${trimmed}`;
}

async function postJson(url, apiKey, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "*/*",
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    throw new Error(typeof data?.error?.message === "string" ? data.error.message : text || `HTTP ${response.status}`);
  }
  return data;
}

function extractGeminiImage(data) {
  if (Array.isArray(data?.candidates)) {
    for (const candidate of data.candidates) {
      for (const part of candidate?.content?.parts || []) {
        const inline = part?.inline_data || part?.inlineData;
        if (inline?.data) {
          return ensureDataUrl(inline.data, inline.mime_type || inline.mimeType || "image/jpeg");
        }
      }
    }
  }
  if (Array.isArray(data?.data) && data.data[0]?.b64_json) {
    return ensureDataUrl(data.data[0].b64_json, "image/jpeg");
  }
  return null;
}

function extractJimengImage(data) {
  if (Array.isArray(data?.data) && data.data[0]) {
    const item = data.data[0];
    if (item.b64_json) return ensureDataUrl(item.b64_json, "image/jpeg");
    if (item.url) return item.url;
  }
  return null;
}

function buildTypographyArtPrompt({ meta, brief }) {
  const title = brief?.title || meta?.query || "节日海报";
  const query = meta?.query || brief?.title || "电商海报";
  const paletteIntent = brief?.palette?.designIntent || "";
  const typoHint = [brief?.typography?.pairing, brief?.strategy?.typographyLayout].filter(Boolean).join(" ");
  return `请基于用户需求“${query}”生成一张艺术化标题字型参考图。主标题文字为“${title}”。仅聚焦字体设计本身，不要生成完整海报，不要复杂场景，不要商品主体，不要人物，不要包装，不要装饰插画，不要额外文案。画面必须以单个主标题字型为唯一主体，居中构图，必须为纯白色背景（#FFFFFF），禁止渐变背景、纹理背景、场景背景、装饰背景，强调中文字体设计、花体、书写感、装饰性 display、高级感、节庆浪漫氛围，适合品牌海报 KV 与电商活动头图。输出应更像字体提案 / 标题字设计稿，而不是海报成品。补充语义：${paletteIntent} ${typoHint}`;
}

async function generateTypographyArtifacts({ meta, brief }) {
  if (!brief?.typography) {
    return { prompt: null, generatedAt: new Date().toISOString(), title: brief?.title || meta?.query || "节日海报", query: meta?.query || "", models: [] };
  }

  const prompt = buildTypographyArtPrompt({ meta, brief });
  const [geminiResult, doubaoResult] = await Promise.allSettled([
    postJson(GEMINI_API_URL, GEMINI_API_KEY, {
      model: "Gemini 3-Pro-Image-Preview",
      contents: { role: "USER", parts: [{ text: prompt }] },
      generation_config: { response_modalities: ["TEXT", "IMAGE"] },
      stream: false,
    }),
    postJson(JIMENG_API_URL, JIMENG_API_KEY, {
      model: "doubao-seedream-4-5-251128",
      prompt,
      size: "2K",
      sequential_image_generation: "disabled",
      response_format: "b64_json",
      watermark: true,
    }),
  ]);

  const geminiUrl = geminiResult.status === "fulfilled" ? extractGeminiImage(geminiResult.value) || "" : "";
  const doubaoUrl = doubaoResult.status === "fulfilled" ? extractJimengImage(doubaoResult.value) || "" : "";

  return {
    prompt,
    generatedAt: new Date().toISOString(),
    title: brief?.title || meta?.query || "节日海报",
    query: meta?.query || "",
    models: [
      geminiResult.status === "fulfilled"
        ? { model: "gemini", label: "Gemini", url: geminiUrl, error: geminiUrl ? null : "No image data in response" }
        : { model: "gemini", label: "Gemini", url: "", error: String(geminiResult.reason?.message || geminiResult.reason || "生成失败") },
      doubaoResult.status === "fulfilled"
        ? { model: "doubao", label: "Doubao", url: doubaoUrl, error: doubaoUrl ? null : "No image data in response" }
        : { model: "doubao", label: "Doubao", url: "", error: String(doubaoResult.reason?.message || doubaoResult.reason || "生成失败") },
    ],
  };
}

async function main() {
  const args = parseArgs(process.argv);
  const runId = nowRunId(args.query);
  const historyDir = path.join(skillDir, "history", runId);
  const outCsv = path.join(historyDir, "results.csv");
  const skippedCsv = path.join(historyDir, "skipped.csv");
  ensureDir(historyDir);

  if (args.driver === "cdp") {
    const cdpScript = path.join(skillDir, "scripts", "scrape-cdp-screenshot.mjs");
    const shotsDir = path.join(historyDir, "screenshots");
    const cdpArgs = [args.query, "--cdp", args.cdp, "--out", outCsv, "--skipped", skippedCsv, "--screenshots", shotsDir];
    if (args.sites) cdpArgs.push("--sites", args.sites);
    console.log(`\n[design-plan] Running CDP screenshot scraper for query: ${args.query}`);
    execNode(cdpScript, cdpArgs);
  } else if (args.driver === "user" || args.driver === "chrome-relay") {
    const browserScript = path.join(skillDir, "scripts", "scrape-openclaw-browser.mjs");
    const shotsDir = path.join(historyDir, "screenshots");
    const browserArgs = [args.query, "--profile", args.driver, "--out", outCsv, "--skipped", skippedCsv, "--screenshots", shotsDir];
    if (args.sites) browserArgs.push("--sites", args.sites);
    console.log(`\n[design-plan] Running OpenClaw browser scraper (${args.driver}) for query: ${args.query}`);
    execNode(browserScript, browserArgs);
  } else {
    const runScript = path.join(skillDir, "scripts", "run.mjs");
    const shotsDir = path.join(historyDir, "screenshots");
    const runArgs = [args.query, "--driver", args.driver, "--n", String(args.n), "--out", outCsv, "--skipped", skippedCsv, "--screenshots", shotsDir];
    if (args.sites) runArgs.push("--sites", args.sites);
    if (args.interactive) runArgs.push("--interactive");
    console.log(`\n[design-plan] Running scraper for query: ${args.query}`);
    execNode(runScript, runArgs);
  }

  const results = readCsv(outCsv);
  const skipped = readCsv(skippedCsv);
  const siteIdsForMeta = args.sites ? args.sites.split(",").map((s) => s.trim()).filter(Boolean).filter((s) => s.toLowerCase() !== "undefined") : loadDefaultSiteIds();
  const meta = { runId, query: args.query, n: args.n, sites: siteIdsForMeta, createdAt: new Date().toISOString(), counts: { results: results.length, skipped: skipped.length }, driver: args.driver };

  const context = buildAnalysisContext({ historyDir, meta, results, skipped });
  const preflight = analysisPreflight();
  writeJson(path.join(historyDir, "analysis-preflight.json"), preflight);

  let analysisOutputs = {};
  let brief = makePreflightBrief(context, preflight);
  if (preflight.ok) {
    try {
      analysisOutputs = await runAnalysisPipeline({ skillDir, historyDir, context });
      brief = await synthesizeBrief({ skillDir, historyDir, context, outputs: analysisOutputs });
    } catch (e) {
      console.warn("[analysis] Pipeline interrupted, attempting best-effort resume:", String(e?.message || e));
      const { resumeAnalysisRun } = await import("./resume-analysis-lib.mjs");
      const resumed = await resumeAnalysisRun({ skillDir, historyDir });
      analysisOutputs = resumed.outputs;
      brief = resumed.brief;
    }
  } else {
    console.warn(`[analysis] Skipped by preflight: ${preflight.reason}`);
  }

  if (!brief.title) brief.title = context.nodeName;
  if (!brief.philosophy && brief.strategy?.coreMindset) brief.philosophy = brief.strategy.coreMindset;
  if (!brief._analysisPreflight) brief._analysisPreflight = preflight;

  let typographyArt = { prompt: null, generatedAt: new Date().toISOString(), title: brief?.title || meta.query, query: meta.query, models: [] };
  try {
    typographyArt = await generateTypographyArtifacts({ meta, brief });
  } catch (error) {
    console.warn("[typography-art] generation failed:", String(error?.message || error));
    typographyArt = {
      prompt: null,
      generatedAt: new Date().toISOString(),
      title: brief?.title || meta.query,
      query: meta.query,
      models: [
        { model: "gemini", label: "Gemini", url: "", error: String(error?.message || error || "生成失败") },
        { model: "doubao", label: "Doubao", url: "", error: String(error?.message || error || "生成失败") },
      ],
    };
  }

  try {
    const moduleSearches = {
      shape: runStrategyVisualScrape({ runId, moduleId: "shape", query: buildModuleQuery(meta.query, "shape", brief), driver: args.driver, cdp: args.cdp }),
      material: runStrategyVisualScrape({ runId, moduleId: "material", query: buildModuleQuery(meta.query, "material", brief), driver: args.driver, cdp: args.cdp }),
    };

    const strategyVisuals = buildStrategyVisuals({ runId, meta, brief, moduleSearches });

    writeJson(path.join(historyDir, "results.json"), results);
    writeJson(path.join(historyDir, "skipped.json"), skipped);
    writeJson(path.join(historyDir, "meta.json"), meta);
    writeJson(path.join(historyDir, "brief.json"), brief);
    writeJson(path.join(historyDir, "typography-art.json"), typographyArt);
    writeJson(path.join(historyDir, "strategy-visuals.json"), strategyVisuals);
    fs.writeFileSync(path.join(historyDir, "query.txt"), args.query + "\n", "utf8");

    const publicHistory = path.join(moodboardDir, "client", "public", "history", runId);
    ensureDir(publicHistory);
    for (const name of ["results.json", "skipped.json", "meta.json", "brief.json", "analysis-preflight.json", "typography-art.json", "strategy-visuals.json"]) {
      fs.copyFileSync(path.join(historyDir, name), path.join(publicHistory, name));
    }
    exportThemeTokensForRun({ historyDir, runId, publicDirs: [publicHistory] });

    const shotsSrc = path.join(historyDir, "screenshots");
    if (fs.existsSync(shotsSrc)) {
      const shotsDst = path.join(publicHistory, "screenshots");
      ensureDir(shotsDst);
      for (const name of fs.readdirSync(shotsSrc)) {
        const src = path.join(shotsSrc, name);
        const dst = path.join(shotsDst, name);
        if (fs.statSync(src).isFile()) fs.copyFileSync(src, dst);
      }
    }

    const strategyVisualsDir = path.join(historyDir, "strategy-visuals");
    if (fs.existsSync(strategyVisualsDir)) {
      const publicStrategyDir = path.join(publicHistory, "strategy-visuals");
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
          if (name === "screenshots" && fs.statSync(src).isDirectory()) {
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

    const latestDir = path.join(moodboardDir, "client", "public", "design-plan");
    ensureDir(latestDir);
    writeJson(path.join(latestDir, "latest.json"), { runId, updatedAt: meta.createdAt });

    console.log(`\n[moodboard] Published run ${runId}`);
    console.log(`- History folder: ${historyDir}`);
    console.log(`- Web data: ${publicHistory}`);
    console.log(`\nOpen: http://127.0.0.1:5177/?run=${encodeURIComponent(runId)}`);
  } catch (publishError) {
    console.warn("[publish] Failed, attempting resume publish:", String(publishError?.message || publishError));
    writeJson(path.join(historyDir, "meta.json"), meta);
    writeJson(path.join(historyDir, "brief.json"), brief);
    writeJson(path.join(historyDir, "results.json"), results);
    writeJson(path.join(historyDir, "skipped.json"), skipped);
    writeJson(path.join(historyDir, "typography-art.json"), typographyArt);
    const resumeScript = path.join(skillDir, "scripts", "resume-publish-strategy-visuals.mjs");
    execNode(resumeScript, ["--run-id", runId, "--driver", args.driver, "--cdp", args.cdp]);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
