import path from "node:path";
import { callJsonModel, readTextIfExists, renderTemplate } from "./lib/brief-model.mjs";
import { readJson, writeJson, buildStatusSummary } from "./lib/design-plan-utils.mjs";
import { normalizeBriefOutput } from "./lib/normalize-analysis.mjs";

function buildSummaryInputs(context, outputs) {
  const festival = outputs?.["festival-traits"] || {};
  const audience = outputs?.audience || {};
  const commerce = outputs?.["commerce-strategy"] || {};
  const color = outputs?.["color-strategy"] || {};
  const typography = outputs?.["typography-strategy"] || {};

  return {
    context: {
      nodeName: context?.nodeName,
      userIntent: context?.userIntent,
      notes: context?.notes,
      resultsSample: Array.isArray(context?.resultsSample) ? context.resultsSample.slice(0, 6) : [],
    },
    summaryInputs: {
      festivalTraits: festival?.festivalTraits || [],
      signals: festival?.signals || [],
      audience: audience?.audience || [],
      commerceStrategy: commerce?.commerceStrategy || [],
      conversionGoal: commerce?.conversionGoal || "",
      informationHierarchy: commerce?.informationHierarchy || "",
      colorReasoning: color?.colorReasoning || [],
      selectedPaletteId: color?.selectedPaletteId || "user-intent",
      paletteName: color?.palette?.systemName || "",
      paletteDirection: color?.palette?.colorIntent?.direction || "",
      typographyReasoning: typography?.typographyReasoning || [],
      typographyPairing: typography?.typography?.pairing || "",
    },
  };
}

function buildLocalBrief(nodeName, outputs, summary = {}) {
  const colorStrategy = outputs?.["color-strategy"] || {};
  const typographyStrategy = outputs?.["typography-strategy"] || {};
  const commerceStrategy = outputs?.["commerce-strategy"] || {};
  const festivalTraits = outputs?.["festival-traits"] || {};
  const audience = outputs?.audience || {};

  return {
    title: summary?.title || nodeName,
    philosophy: summary?.philosophy || "基于多维分析整合出的设计方向。",
    keywords: Array.isArray(summary?.keywords) && summary.keywords.length ? summary.keywords : [nodeName],
    paletteOptions: colorStrategy?.paletteOptions || [],
    selectedPaletteId: colorStrategy?.selectedPaletteId || "user-intent",
    palette:
      colorStrategy?.palette || {
        systemName: "Fallback Theme",
        designIntent: "本地组装的降级色彩系统。",
        colorIntent: { moods: [], brandSignals: [], direction: "" },
        seedColor: { name: "Fallback", hex: "#4666A8", oklch: "", reason: "" },
        themeModel: { method: "Material Theme Builder / HCT-inspired", accessibility: "" },
        rolePalettes: [],
        lightScheme: {},
        darkScheme: {},
        cssVariables: {},
      },
    typography:
      typographyStrategy?.typography || {
        pairing: "System",
        heading: { family: "system-ui", weights: [] },
        body: { family: "system-ui", weights: [] },
        googleFontsUrl: "",
        options: [],
      },
    strategy: {
      coreMindset: summary?.strategy?.coreMindset || commerceStrategy?.conversionGoal || "聚焦清晰表达与快速识别",
      visualTone: summary?.strategy?.visualTone || "理性、清晰、克制",
      shapeLanguage: summary?.strategy?.shapeLanguage || "几何化、模块化、规则化",
      materialLight: summary?.strategy?.materialLight || "低噪声背景配合清晰对比",
      motion: Array.isArray(summary?.strategy?.motion) && summary.strategy.motion.length ? summary.strategy.motion : ["轻量过渡", "重点信息先入"],
      copyTone: summary?.strategy?.copyTone || "直接、明确、少修饰",
      typographyLayout: summary?.strategy?.typographyLayout || commerceStrategy?.informationHierarchy || "标题优先，信息分层清楚",
      scenarioFocus: summary?.strategy?.scenarioFocus || "适合快速浏览与核对场景",
      enKeywords: Array.isArray(summary?.strategy?.enKeywords) && summary.strategy.enKeywords.length ? summary.strategy.enKeywords : (festivalTraits?.signals || []),
    },
    analysisProcess: {
      festivalTraits: festivalTraits?.festivalTraits || [],
      audience: audience?.audience || [],
      commerceStrategy: commerceStrategy?.commerceStrategy || [],
      colorReasoning: colorStrategy?.colorReasoning || [],
      typographyReasoning: typographyStrategy?.typographyReasoning || [],
      evidenceFromAssets: Array.isArray(summary?.analysisProcess?.evidenceFromAssets) ? summary.analysisProcess.evidenceFromAssets : [],
    },
  };
}

function fallbackBrief(nodeName, outputs) {
  return buildLocalBrief(nodeName, outputs, {
    philosophy: "(fallback) 基于已有维度分析生成失败，保留降级输出。",
    strategy: {
      visualTone: "(fallback)",
      shapeLanguage: "(fallback)",
      materialLight: "(fallback)",
      motion: ["(fallback)"],
      copyTone: "(fallback)",
      scenarioFocus: "(fallback)",
    },
  });
}

export async function synthesizeBrief({ skillDir, historyDir, context, outputs }) {
  const synthDir = path.join(skillDir, "analysis", "synthesizer");
  const system = readTextIfExists(path.join(synthDir, "prompt.system.md"));
  const statusPath = path.join(historyDir, "analysis", "status.json");
  const status = buildStatusSummary(readJson(statusPath, {}));

  status.brief = { status: "running", updatedAt: new Date().toISOString() };
  writeJson(statusPath, status);

  const summarySchema = {
    title: "...",
    strategy: {
      coreMindset: "...",
      visualTone: "...",
      shapeLanguage: "...",
      materialLight: "...",
      motion: ["..."],
      copyTone: "...",
      typographyLayout: "...",
      scenarioFocus: "...",
      enKeywords: ["..."],
    },
    analysisProcess: {
      evidenceFromAssets: [
        {
          site: "...",
          page_url: "https://...",
          image_url: "https://...",
          whyRelevant: "...",
        },
      ],
    },
    keywords: ["..."],
    philosophy: "...",
  };

  const userTemplate = [
    "将以下分析摘要合成为最终简报的轻量总结字段。",
    "只输出严格 JSON。不要 markdown，不要解释。",
    "不要输出 palette、paletteOptions、typography、完整 analysisProcess 列表，它们会由系统本地拼装。",
    "你只需要输出这些字段：title、strategy、analysisProcess.evidenceFromAssets、keywords、philosophy。",
    "strategy.motion 最多 3 条。strategy.enKeywords 最多 6 个短词。keywords 最多 8 个短词。philosophy 仅 1 句。",
    "Context:\n{{contextJson}}",
    "\nSummary inputs:\n{{summaryInputsJson}}",
    "\n按此 schema 返回严格 JSON：\n{{schemaJson}}",
  ].join("\n");

  const summaryInputs = buildSummaryInputs(context, outputs);
  const user = renderTemplate(userTemplate, {
    contextJson: JSON.stringify(summaryInputs.context, null, 2),
    summaryInputsJson: JSON.stringify(summaryInputs.summaryInputs, null, 2),
    schemaJson: JSON.stringify(summarySchema, null, 2),
  });

  try {
    const summary = await callJsonModel({ system, user, temperature: 0.25, maxTokens: 500 });
    const brief = buildLocalBrief(context.nodeName, outputs, summary);
    const normalized = normalizeBriefOutput(brief, context.nodeName);
    writeJson(path.join(historyDir, "brief.json"), normalized);
    status.brief = { status: "done", updatedAt: new Date().toISOString() };
    writeJson(statusPath, status);
    return normalized;
  } catch (error) {
    const fallback = normalizeBriefOutput(fallbackBrief(context.nodeName, outputs), context.nodeName);
    fallback._error = String(error?.message || error);
    writeJson(path.join(historyDir, "brief.json"), fallback);
    status.brief = {
      status: "error",
      updatedAt: new Date().toISOString(),
      error: String(error?.message || error),
    };
    writeJson(statusPath, status);
    return fallback;
  }
}
