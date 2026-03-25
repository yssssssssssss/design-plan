import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "../..");
const skillScriptPath = path.join(
  rootDir,
  "motion",
  "skills",
  "ui-ux-pro-max-skill",
  "src",
  "ui-ux-pro-max",
  "scripts",
  "search.py",
);

function safeString(value, fallback = "") {
  return value === undefined || value === null ? fallback : String(value);
}

function safeNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function exists(filePath) {
  try {
    return fs.existsSync(filePath);
  } catch {
    return false;
  }
}

function runSearch(query, args = []) {
  if (!exists(skillScriptPath)) {
    return { ok: false, reason: "skill-script-missing", data: null };
  }

  try {
    const stdout = execFileSync(
      "python3",
      [skillScriptPath, safeString(query), ...args, "--json"],
      {
        encoding: "utf8",
        timeout: 15000,
        maxBuffer: 1024 * 1024,
      },
    );
    return { ok: true, data: JSON.parse(stdout) };
  } catch (error) {
    return {
      ok: false,
      reason: safeString(error?.message || error, "search-failed"),
      data: null,
    };
  }
}

function firstResult(result) {
  return result?.ok && Array.isArray(result?.data?.results) ? (result.data.results[0] || null) : null;
}

function uniqueStrings(values = []) {
  return Array.from(new Set(values.map((item) => safeString(item).trim()).filter(Boolean)));
}

function parseSectionOrder(sectionOrder = "") {
  return safeString(sectionOrder)
    .split(/\s*,\s*/)
    .map((item) => item.replace(/^\d+\.\s*/, "").trim())
    .filter(Boolean);
}

function buildProductQuery(payload = {}) {
  const businessType = safeString(payload.businessType).toLowerCase();
  if (businessType === "ecommerce") return "ecommerce retail shop store";
  if (businessType === "generic") return safeString(payload.query || payload.title || "modern digital product");
  return safeString(payload.query || payload.title || businessType || "digital product");
}

function buildUxIssueQueries(scores = {}) {
  const urgency = safeNumber(scores.urgency);
  const conversion = safeNumber(scores.conversion);
  const stage = safeNumber(scores.stage);
  const rhythm = safeNumber(scores.rhythm);
  const issues = ["Duration Timing", "Reduced Motion", "Transform Performance"];
  if (urgency >= 2 || conversion >= 2) issues.push("Loading States");
  if (stage >= 2 || rhythm >= 2) issues.push("Easing Functions");
  return uniqueStrings(issues);
}

function buildReviewNotes({ product, landing, style, color, uxItems } = {}) {
  const notes = [];
  if (product) {
    notes.push(`UI/UX Pro Max：产品类型命中 ${product["Product Type"] || "unknown"}，主风格建议 ${product["Primary Style Recommendation"] || "unknown"}。`);
  }
  if (landing) {
    notes.push(`UI/UX Pro Max：落地页结构建议采用 ${landing["Pattern Name"] || "unknown"}，CTA 位置为 ${landing["Primary CTA Placement"] || "unknown"}。`);
  }
  if (color) {
    notes.push(`UI/UX Pro Max：色彩建议采用 ${color.Primary || "-"} 主色与 ${color.Accent || "-"} 强调色，备注为 ${color.Notes || "无"}。`);
  }
  if (style) {
    notes.push(`UI/UX Pro Max：动效风格建议参考 ${style["Style Category"] || "unknown"}，其节奏与实现提示为 ${style["Effects & Animation"] || "无"}。`);
  }
  const highlightedUx = uniqueStrings((uxItems || []).map((item) => item?.Issue).filter(Boolean));
  if (highlightedUx.length) {
    notes.push(`UI/UX Pro Max：本次动效同时约束 ${highlightedUx.join(" / ")}。`);
  }
  return notes;
}

function buildBoosts({ product, landing, style, uxItems, payload } = {}) {
  const boosts = {};
  const productType = safeString(product?.["Product Type"]).toLowerCase();
  const styleCategory = safeString(style?.["Style Category"]).toLowerCase();
  const landingPattern = safeString(landing?.["Pattern Name"]).toLowerCase();
  const issues = uniqueStrings((uxItems || []).map((item) => item?.Issue));

  if (productType.includes("e-commerce")) {
    boosts.conversion = 0.12;
    boosts.clarity = 0.06;
  }
  if (landingPattern.includes("feature-rich") || landingPattern.includes("hero")) {
    boosts.stage = 0.08;
    boosts.conversion = safeNumber(boosts.conversion) + 0.06;
  }
  if (styleCategory.includes("vibrant") || styleCategory.includes("aurora") || styleCategory.includes("motion-driven")) {
    boosts.rhythm = 0.12;
    boosts.urgency = 0.08;
  }
  if (issues.includes("Duration Timing")) boosts.clarity = safeNumber(boosts.clarity) + 0.04;
  if (issues.includes("Transform Performance")) boosts.clarity = safeNumber(boosts.clarity) + 0.03;
  if (issues.includes("Loading States")) boosts.conversion = safeNumber(boosts.conversion) + 0.04;
  if (issues.includes("Reduced Motion")) boosts.premium = 0.03;

  if (safeString(payload?.theme) === "midyearsale") {
    boosts.urgency = safeNumber(boosts.urgency) + 0.05;
    boosts.conversion = safeNumber(boosts.conversion) + 0.05;
  }

  return Object.fromEntries(
    Object.entries(boosts)
      .map(([key, value]) => [key, Number(safeNumber(value).toFixed(2))])
      .filter(([, value]) => value > 0),
  );
}

function buildDirectives({ product, landing, style, color, uxItems, payload } = {}) {
  const sectionOrder = parseSectionOrder(landing?.["Section Order"]);
  const styleCategory = safeString(style?.["Style Category"]);
  const ctaPlacement = safeString(landing?.["Primary CTA Placement"]);
  const conversionOptimization = safeString(landing?.["Conversion Optimization"]);
  const effects = safeString(style?.["Effects & Animation"]);
  const issues = uniqueStrings((uxItems || []).map((item) => item?.Issue));

  const chips = uniqueStrings([
    safeString(product?.["Product Type"]),
    styleCategory,
    ctaPlacement.includes("sticky") ? "Sticky CTA" : "",
  ]).slice(0, 3);

  const directives = {
    hero: {
      badgeText: safeString(payload?.theme) === "midyearsale" ? "618 节奏强化" : safeString(product?.["Product Type"] || "UI/UX Guidance"),
      emphasis: /countdown|sticky/i.test(`${landing?.["Section Order"] || ""} ${ctaPlacement}`) ? "countdown-and-main-benefit" : "headline-anchor",
      styleLabel: styleCategory || undefined,
    },
    sequence: {
      showNarrativeLabel: true,
      explainOrder: true,
      stageLabels: sectionOrder.slice(0, 3),
    },
    conversion: {
      ctaAfterBenefit: true,
      ctaPlacement: /sticky/i.test(ctaPlacement) ? "sticky-with-bottom" : "after-features",
      showPrice: true,
      priceDominance: /pricing|compare|discount|cta/i.test(conversionOptimization) || safeString(payload?.businessType) === "ecommerce",
      benefitText: conversionOptimization || undefined,
      ctaText: safeString(payload?.theme) === "midyearsale" ? "立即抢购" : undefined,
    },
    content: {
      chips,
    },
    visual: {
      productType: safeString(product?.["Product Type"]),
      styleCategory,
      accent: safeString(color?.Accent),
      primary: safeString(color?.Primary),
      background: safeString(color?.Background),
      foreground: safeString(color?.Foreground),
      mutedForeground: safeString(color?.["Muted Foreground"]),
      motionRhythm: effects || undefined,
    },
    motion: {
      durationToken: issues.includes("Duration Timing") ? "200-300ms" : "",
      reducedMotion: issues.includes("Reduced Motion"),
      transformOnly: issues.includes("Transform Performance"),
    },
  };

  return directives;
}

export function runUiUxProMaxMotionSkill(payload = {}) {
  if (!exists(skillScriptPath)) {
    return {
      status: "unavailable",
      appliedSkill: null,
      boosts: {},
      directives: {},
      reviewNotes: ["UI/UX Pro Max skill 未找到可执行脚本。"],
      evidence: {},
    };
  }

  const productSearch = runSearch(buildProductQuery(payload), ["--domain", "product"]);
  const product = firstResult(productSearch);
  const styleQuery = safeString(product?.["Primary Style Recommendation"] || payload.query || payload.title || "modern product");
  const landingQuery = safeString(product?.["Landing Page Pattern"] || "Hero + Features + CTA");
  const colorQuery = safeString(product?.["Product Type"] || payload.businessType || "digital product");

  const styleSearch = runSearch(styleQuery, ["--domain", "style"]);
  const landingSearch = runSearch(landingQuery, ["--domain", "landing"]);
  const colorSearch = runSearch(colorQuery, ["--domain", "color"]);
  const uxItems = buildUxIssueQueries(payload?.scores || {})
    .map((issue) => firstResult(runSearch(issue, ["--domain", "ux"])))
    .filter(Boolean);

  const style = firstResult(styleSearch);
  const landing = firstResult(landingSearch);
  const color = firstResult(colorSearch);
  const reviewNotes = buildReviewNotes({ product, landing, style, color, uxItems });

  if (!product && !style && !landing && !color && !uxItems.length) {
    return {
      status: "no-match",
      appliedSkill: null,
      boosts: {},
      directives: {},
      reviewNotes: ["UI/UX Pro Max skill 已执行，但当前需求未命中稳定设计建议。"],
      evidence: {
        productSearch: productSearch?.data || null,
        styleSearch: styleSearch?.data || null,
        landingSearch: landingSearch?.data || null,
        colorSearch: colorSearch?.data || null,
      },
    };
  }

  return {
    status: "applied",
    appliedSkill: {
      id: "skill/ui-ux-pro-max-motion-guidance",
      name: "UI/UX Pro Max Motion Guidance",
      source: "ui-ux-pro-max",
    },
    boosts: buildBoosts({ product, landing, style, uxItems, payload }),
    directives: buildDirectives({ product, landing, style, color, uxItems, payload }),
    reviewNotes,
    evidence: {
      product,
      landing,
      style,
      color,
      ux: uxItems,
    },
  };
}
