import { enhanceMotionPlan } from "./motion-enhancer.mjs";
import { resolveMotionSpecBundle } from "./motion-specs.mjs";
import { parseMotionQueryIntent } from "./query-intent-parser.mjs";
import { buildMotionScenePlan } from "./motion-scene-planner.mjs";

function joinedBriefText(query = "", brief = {}, title = "") {
  return [
    query,
    title,
    brief?.title || "",
    brief?.philosophy || "",
    brief?.strategy?.coreMindset || "",
    brief?.strategy?.visualTone || "",
    brief?.strategy?.scenarioFocus || "",
    brief?.strategy?.copyTone || "",
    brief?.strategy?.shapeLanguage || "",
    brief?.strategy?.materialLight || "",
    ...(Array.isArray(brief?.keywords) ? brief.keywords : []),
    ...((brief?.strategy?.motion || []).filter(Boolean)),
  ].join(" ");
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function topEntries(obj = {}, count = 3) {
  return Object.entries(obj)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key]) => key);
}

function toReadableTitle(query = "", brief = {}, title = "") {
  return String(title || brief?.title || query || "动态视觉方案")
    .replace(/轻量设计简报|轻量简报/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function pickFirstRegex(text = "", patterns = []) {
  for (const { re, value } of patterns) {
    if (re.test(text)) return value;
  }
  return "";
}

function buildBaseSignalScores(query = "", brief = {}, title = "") {
  const text = joinedBriefText(query, brief, title);
  const scores = {
    urgency: 0,
    conversion: 0,
    stage: 0,
    atmosphere: 0,
    clarity: 0,
    gift: 0,
    premium: 0,
    rhythm: 0,
  };

  if (/(618|双11|大促|秒杀|限时|开抢|倒计时|爆发|抢购|flash deal|countdown)/i.test(text)) scores.urgency += 3;
  if (/(转化|cta|购买|下单|利益点|价格|券|满减|低价|让利|囤货|成交)/i.test(text)) scores.conversion += 3;
  if (/(预热|爆发|返场|阶段|节奏|节点|节拍|切换|节奏感)/i.test(text)) scores.stage += 3;
  if (/(氛围|情绪|节日|浪漫|团圆|月夜|暖光|柔和|发光|材质)/i.test(text)) scores.atmosphere += 2;
  if (/(快读|清晰|信息层级|层级|扫读|识别|明确|理解成本)/i.test(text)) scores.clarity += 2;
  if (/(礼盒|开盒|礼赠|惊喜|揭晓|揭示|开箱)/i.test(text)) scores.gift += 3;
  if (/(高级|高质感|轻奢|精致|优雅|premium)/i.test(text)) scores.premium += 2;
  if (/(年轻|活力|潮流|跳动|节奏|律动|动感)/i.test(text)) scores.rhythm += 2;

  if (/(中秋|月|桂花|团圆)/i.test(text)) {
    scores.atmosphere += 2;
    scores.rhythm += 1;
  }
  if (/(情人|浪漫|告白|心动|甜蜜)/i.test(text)) {
    scores.atmosphere += 2;
    scores.gift += 1;
  }
  if (/(年货|新春|春节|红包|备货|礼遇)/i.test(text)) {
    scores.conversion += 1;
    scores.atmosphere += 1;
    scores.gift += 1;
  }

  return scores;
}

function applySignalWeights(scores = {}, weights = {}) {
  const next = { ...scores };
  for (const [key, value] of Object.entries(weights || {})) {
    next[key] = Number(((next[key] || 0) * Number(value || 1)).toFixed(2));
  }
  return next;
}

function inferMotionTheme(query = "", brief = {}, title = "") {
  const text = joinedBriefText(query, brief, title);
  if (/(618|年中大促|满减|用券|囤货|爆发期|低价让利)/.test(text)) return "midyearsale";
  if (/(中秋|月|团圆|桂花|赏月)/.test(text)) return "midautumn";
  if (/(情人节|告白|浪漫|甜蜜|礼赠|心动|约会)/.test(text)) return "valentine";
  if (/(年货|春节|新春|红包|礼盒|灯笼|备货)/.test(text)) return "yeargoods";
  return "generic";
}

export function isMidYearSaleMotion(query = "", brief = {}, title = "") {
  return inferMotionTheme(query, brief, title) === "midyearsale";
}

export function buildMotionGenerationContext(query = "", brief = {}, title = "") {
  const specBundle = resolveMotionSpecBundle(query, brief, title);
  const baseScores = buildBaseSignalScores(query, brief, title);
  const weightedScores = applySignalWeights(baseScores, specBundle?.merged?.signalWeights || {});
  const enhancement = enhanceMotionPlan({
    query,
    brief,
    title,
    scores: weightedScores,
    specBundle,
  });
  const intentProfile = parseMotionQueryIntent({
    query,
    brief,
    title,
    scores: enhancement?.boostedScores || weightedScores,
    specBundle,
    enhancement,
  });
  const scenePlan = buildMotionScenePlan({
    scores: enhancement?.boostedScores || weightedScores,
    specBundle,
    enhancement,
    intentProfile,
  });
  return {
    theme: specBundle?.theme || inferMotionTheme(query, brief, title),
    specBundle,
    baseScores,
    scores: enhancement?.boostedScores || weightedScores,
    enhancement,
    intentProfile,
    scenePlan,
  };
}

export function buildMotionBadgeText(query = "", title = "", brief = {}, directives = {}, context = {}) {
  const skillBadge = directives?.hero?.badgeText || directives?.visual?.productType;
  if (skillBadge) return skillBadge;
  if (context?.intentProfile?.festivalBadge) return context.intentProfile.festivalBadge;
  const text = joinedBriefText(query, brief, title);
  if (/618/.test(text)) return "618 限时";
  if (/双11|11\.11/.test(text)) return "双11 加码";
  if (/情人/.test(text)) return "限定礼遇";
  if (/中秋/.test(text)) return "中秋礼遇";
  if (/年货|新春/.test(text)) return "新春礼遇";
  return "限时推荐";
}

export function buildMotionCtaText(query = "", title = "", brief = {}, directives = {}, context = {}) {
  const skillCta = directives?.conversion?.ctaText;
  if (skillCta) return skillCta;
  if (context?.theme === "midautumn") return /礼盒|礼遇/.test(joinedBriefText(query, brief, title)) ? "查看礼盒" : "查看礼遇";
  const text = joinedBriefText(query, brief, title);
  if (/618|双11|大促|购物节/.test(text)) return "立即抢购";
  if (/情人|礼赠/.test(text)) return "查看礼遇";
  if (/中秋/.test(text)) return "查看活动";
  return "立即查看";
}

export function buildMotionAccent(query = "", title = "", brief = {}, directives = {}, context = {}) {
  const skillAccent = directives?.visual?.accent || directives?.visual?.primary;
  if (skillAccent) return skillAccent;
  const theme = context?.theme || inferMotionTheme(query, brief, title);
  const specAccent = context?.specBundle?.merged?.tokens?.accent;
  if (specAccent) return specAccent;
  if (theme === "midyearsale") return "#FF5A36";
  if (theme === "yeargoods") return "#D84B2A";
  if (theme === "valentine") return "#D14B7A";
  if (theme === "midautumn") return "#C84A3A";
  return "#4666A8";
}

function buildBenefitText(query = "", brief = {}, title = "", directives = {}, context = {}) {
  if (directives?.conversion?.benefitText) return directives.conversion.benefitText;
  if (context?.theme === "midautumn") {
    return "礼盒礼遇与节庆氛围自然出现";
  }
  const text = joinedBriefText(query, brief, title);
  if (/满减/.test(text) && /用券|券/.test(text)) return "满减叠券双重优惠";
  if (/满减/.test(text)) return "跨店满减快速读懂";
  if (/用券|券/.test(text)) return "先领券再下单";
  if (/囤货/.test(text)) return "囤货组合更划算";
  if (/低价|让利/.test(text)) return "直降利益点先被看见";
  return "核心利益点优先收口";
}

function buildPriceText(query = "", brief = {}, title = "", directives = {}, context = {}) {
  if (directives?.conversion?.priceText) return directives.conversion.priceText;
  if (context?.theme === "midautumn") return "中秋限定";
  const text = joinedBriefText(query, brief, title);
  if (/618|双11|低价|让利|大促/.test(text)) return "¥299 起";
  if (/礼赠|情人/.test(text)) return "限定礼遇";
  return "重点信息";
}

function buildStageLabels(query = "", brief = {}, title = "", directives = {}, context = {}) {
  if (Array.isArray(directives?.sequence?.stageLabels) && directives.sequence.stageLabels.length) {
    return directives.sequence.stageLabels.slice(0, 3);
  }
  if (context?.theme === "midautumn") return ["月夜氛围", "礼盒揭示", "礼遇引导"];
  const text = joinedBriefText(query, brief, title);
  if (/预热|爆发|返场/.test(text)) return ["预热领券", "爆发开抢", "返场补货"];
  if (/618|年中大促/.test(text)) return ["锁定优惠", "开抢爆发", "转化收口"];
  if (/情人|礼赠/.test(text)) return ["情绪建立", "礼遇亮相", "行动收口"];
  if (/中秋/.test(text)) return ["氛围建立", "主视觉强化", "优惠提示"];
  return ["主题建立", "重点强化", "行动收口"];
}

function buildInfoChips(query = "", brief = {}, title = "", directives = {}, context = {}) {
  const skillChips = Array.isArray(directives?.content?.chips) ? directives.content.chips.filter(Boolean) : [];
  if (skillChips.length) return skillChips.slice(0, 3);
  if (context?.theme === "midautumn") return ["中秋", "团圆", "礼盒"];
  const source = [
    ...(Array.isArray(brief?.keywords) ? brief.keywords : []),
    ...(Array.isArray(brief?.strategy?.enKeywords) ? brief.strategy.enKeywords : []),
  ].filter(Boolean);
  const chips = [];
  for (const item of source) {
    const value = String(item).trim();
    if (!value || value.length > 14) continue;
    if (chips.includes(value)) continue;
    chips.push(value);
    if (chips.length >= 3) break;
  }
  if (chips.length) return chips;
  const fallbackText = joinedBriefText(query, brief, title);
  if (/618|大促/.test(fallbackText)) return ["限时开抢", "跨店满减", "囤货更省"];
  return ["主题氛围", "重点信息", "行动转化"];
}

export function inferMotionDemandProfile(query = "", brief = {}) {
  const { scores, intentProfile } = buildMotionGenerationContext(query, brief, brief?.title || "");
  if (Array.isArray(intentProfile?.plannerNotes) && intentProfile.plannerNotes.length) {
    return intentProfile.plannerNotes.slice(0, 3);
  }
  const dominant = topEntries(scores, 3);
  const map = {
    urgency: "让时效性被一眼感知",
    conversion: "让价格利益点与 CTA 推动转化",
    stage: "让活动阶段与阅读顺序更容易理解",
    atmosphere: "让主题氛围先建立情绪锚点",
    clarity: "让信息层级更清晰易扫读",
    gift: "让揭示感与惊喜感更自然出现",
    premium: "让整体运动更克制但更有质感",
    rhythm: "让节奏变化形成更强记忆点",
  };
  return dominant.map((key) => map[key]).filter(Boolean);
}

function buildDemandSentence(scores = {}, query = "", brief = {}) {
  const dominant = topEntries(scores, 3);
  const phrases = {
    urgency: "先快速感知时效性与进入窗口",
    conversion: "再把价格利益点与 CTA 收束成下单动作",
    stage: "并用阶段切换解释活动节奏",
    atmosphere: "先建立主题氛围与情绪锚点",
    clarity: "同时降低理解成本并提升扫读效率",
    gift: "再通过揭示感增强惊喜体验",
    premium: "保持高级、克制而不僵硬的运动质感",
    rhythm: "通过节奏变化建立视觉记忆点",
  };
  const parts = dominant.map((key) => phrases[key]).filter(Boolean);
  const subject = toReadableTitle(query, brief, brief?.title || "") || query || "当前主题";
  return `在“${subject}”场景里，用户需要${parts.join("，")}。`;
}

export function buildMotionIntent(query = "", brief = {}) {
  const { scores, specBundle, enhancement, intentProfile, scenePlan } = buildMotionGenerationContext(query, brief, brief?.title || "");
  const dominant = topEntries(scores, 3);
  const summaryMap = {
    urgency: "时效性压力",
    conversion: "价格与 CTA 转化",
    stage: "阶段切换识别",
    atmosphere: "主题氛围建立",
    clarity: "信息层级清晰",
    gift: "揭示与惊喜感",
    premium: "高级质感表达",
    rhythm: "节奏记忆点",
  };
  const goalsMap = {
    urgency: "首屏先建立明确的时间窗口感",
    conversion: "把注意力最终收束到利益点与 CTA",
    stage: "用动态顺序解释信息先后关系",
    atmosphere: "让用户先感知情绪再读取信息",
    clarity: "保证动态存在但不破坏可读性",
    gift: "让关键内容在揭示瞬间更有记忆点",
    premium: "让动效克制、流畅且不显廉价",
    rhythm: "通过强弱变化制造节奏层次",
  };

  return {
    userDemand: intentProfile?.primaryGoal === "festival-atmosphere"
      ? `在“${toReadableTitle(query, brief, brief?.title || "") || query || "当前主题"}”场景里，用户需要先进入节庆情绪，再感知礼盒/礼遇内容，最后被温和引导到行动入口。`
      : buildDemandSentence(scores, query, brief),
    summary: intentProfile?.primaryGoal === "festival-atmosphere"
      ? "用户当前更关注：节庆氛围建立、礼盒揭示与温和行动引导。"
      : `用户当前更关注：${dominant.map((key) => summaryMap[key]).filter(Boolean).join("、")}。`,
    expressionGoals: intentProfile?.primaryGoal === "festival-atmosphere"
      ? [
        "先建立节庆情绪锚点",
        "让礼盒/礼遇内容以揭示方式出现",
        "让 CTA 以后置且温和的方式出现",
      ]
      : dominant.map((key) => goalsMap[key]).filter(Boolean),
    constraints: [
      "首屏核心信息必须可读",
      "动效必须服务诉求，而不是覆盖诉求",
      "输出必须编译为当前页面可播放的网页动效结果",
      ...((intentProfile?.avoid || []).map((item) => `避免：${item}`)),
      ...((specBundle?.merged?.constraints || []).slice(0, 3)),
    ],
    planner: scenePlan?.plan || [],
    specsApplied: specBundle?.applied || [],
    enhancersApplied: enhancement?.appliedEnhancers || [],
  };
}

function buildSceneFamilies(scores = {}, priority = []) {
  const families = [];
  const push = (name) => { if (!families.includes(name)) families.push(name); };

  (priority || []).forEach(push);
  if (scores.urgency >= 2 || scores.clarity >= 2) push("hero-tension");
  if (scores.stage >= 2 || scores.rhythm >= 2) push("sequence-flow");
  if (scores.conversion >= 2) push("conversion-focus");
  if (scores.atmosphere >= 2) push("atmosphere-focus");
  if (scores.gift >= 2) push("reveal-focus");
  if (scores.premium >= 2 && !families.includes("atmosphere-focus")) push("atmosphere-focus");
  if (!families.length) push("hero-tension");
  if (families.length < 3) {
    ["sequence-flow", "conversion-focus", "atmosphere-focus", "reveal-focus"].forEach(push);
  }
  return families.slice(0, 3);
}

function buildPalette(theme, accent, themeTokens = {}) {
  const resolvedAccent = accent || themeTokens?.accent || "#4666A8";
  if (theme === "midyearsale") {
    return { accent: resolvedAccent, glow: themeTokens?.glow || "rgba(255,140,90,0.32)", accentSoft: "rgba(255,255,255,0.12)", textMuted: "rgba(255,255,255,0.72)" };
  }
  if (theme === "valentine") {
    return { accent: resolvedAccent, glow: themeTokens?.glow || "rgba(255,106,169,0.30)", accentSoft: "rgba(255,255,255,0.12)", textMuted: "rgba(255,255,255,0.72)" };
  }
  if (theme === "midautumn") {
    return { accent: resolvedAccent, glow: themeTokens?.glow || "rgba(246,211,109,0.28)", accentSoft: "rgba(255,255,255,0.10)", textMuted: "rgba(255,255,255,0.70)" };
  }
  if (theme === "yeargoods") {
    return { accent: resolvedAccent, glow: themeTokens?.glow || "rgba(246,196,83,0.28)", accentSoft: "rgba(255,255,255,0.11)", textMuted: "rgba(255,255,255,0.72)" };
  }
  return { accent: resolvedAccent, glow: themeTokens?.glow || "rgba(120,160,255,0.25)", accentSoft: "rgba(255,255,255,0.12)", textMuted: "rgba(255,255,255,0.72)" };
}

function truncateDisplayText(value = "", max = 24) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function localizeDisplayText(value = "") {
  const text = String(value || "").trim();
  if (!text) return "";

  const exactMap = {
    "E-commerce": "电商促销",
    "Vibrant & Block-based": "高对比块面",
    "Sticky CTA": "悬浮 CTA",
    "Stage Narrative": "节奏叙事",
    "Reading Flow": "阅读顺序",
    "Hero (value prop)": "主利益点",
    "Feature grid/cards (4-6)": "卖点卡片",
    "Use cases or benefits": "利益说明",
    "Social proof or logos": "信任补强",
    "CTA": "行动收口",
  };

  if (exactMap[text]) return exactMap[text];

  let next = text
    .replace(/Hero \(value prop\)/gi, "主利益点")
    .replace(/Feature grid\/cards \(4-6\)/gi, "卖点卡片")
    .replace(/Use cases or benefits/gi, "利益说明")
    .replace(/Social proof or logos/gi, "信任补强")
    .replace(/\bCTA\b/gi, "行动收口")
    .replace(/E-commerce/gi, "电商促销")
    .replace(/Vibrant & Block-based/gi, "高对比块面")
    .replace(/Sticky CTA/gi, "悬浮 CTA")
    .replace(/Stage Narrative/gi, "节奏叙事")
    .replace(/Reading Flow/gi, "阅读顺序");

  if (/Clear feature hierarchy\. One key message per card\. Strong CTA repetition\./i.test(text)) {
    next = "单卡单信息，重复强化 CTA 收口。";
  }

  return next;
}

function compactDisplayLabel(value = "", max = 10) {
  return truncateDisplayText(localizeDisplayText(value), max);
}

function buildPreviewDisplay(layout = "generic", preview = {}, directives = {}) {
  const stages = (Array.isArray(preview?.stages) ? preview.stages : [])
    .map((item) => compactDisplayLabel(item, 8))
    .filter(Boolean)
    .slice(0, 3);

  const chips = (Array.isArray(preview?.chips) ? preview.chips : [])
    .map((item) => compactDisplayLabel(item, 10))
    .filter(Boolean)
    .slice(0, 3);

  const display = {
    badge: compactDisplayLabel(preview?.badge || directives?.hero?.badgeText || "重点标签", 12),
    headline: truncateDisplayText(preview?.headline || "", 14),
    subline: truncateDisplayText(localizeDisplayText(preview?.subline || ""), 24),
    body: truncateDisplayText(localizeDisplayText(preview?.body || ""), 34),
    benefitText: truncateDisplayText(localizeDisplayText(preview?.benefitText || ""), 26),
    ctaText: truncateDisplayText(localizeDisplayText(preview?.ctaText || ""), 8) || "立即查看",
    eyebrow: compactDisplayLabel(preview?.eyebrow || "节奏叙事", 8),
    revealLabel: compactDisplayLabel(preview?.revealLabel || "重点内容", 10),
    countdownLabel: compactDisplayLabel(preview?.countdownLabel || "核心信息", 10),
    priceText: truncateDisplayText(preview?.priceText || "¥299 起", 10),
    chips,
    stages,
    countdown: (Array.isArray(preview?.countdown) ? preview.countdown : []).slice(0, 3),
    frameMinHeight: layout === "hero-tension" || layout === "sequence-flow" ? 340 : layout === "conversion-focus" ? 312 : 280,
  };

  if (!display.headline) {
    if (layout === "conversion-focus") display.headline = "优惠收口";
    else display.headline = compactDisplayLabel(preview?.title || preview?.body || "动效场景", 14);
  }
  return display;
}

function buildSceneColorSystem(layout = "generic", preview = {}, accent = "") {
  const palette = preview?.palette || {};
  const resolvedAccent = accent || palette?.accent || "#EA580C";
  const isWarm = ["hero-tension", "sequence-flow", "conversion-focus", "reveal-focus"].includes(layout);

  return {
    title: "#FFFFFF",
    body: isWarm ? "rgba(255,244,240,0.92)" : "#FFFFFF",
    muted: palette?.textMuted || "rgba(255,255,255,0.72)",
    panelBg: isWarm ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.08)",
    panelBgSoft: isWarm ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.06)",
    panelBorder: "rgba(255,255,255,0.12)",
    chipBg: "rgba(255,255,255,0.10)",
    chipBorder: "rgba(255,255,255,0.10)",
    chipText: "rgba(255,255,255,0.88)",
    badgeBg: resolvedAccent,
    badgeText: "#FFFFFF",
    priceText: "#FFFFFF",
    railBase: "rgba(255,255,255,0.14)",
    railActive: resolvedAccent,
    divider: "rgba(255,255,255,0.10)",
    ctaGradientStart: resolvedAccent,
    ctaGradientEnd: layout === "conversion-focus" ? "#FF8A57" : "#F58B63",
    ctaText: "#FFFFFF",
    countdownBg: "rgba(255,255,255,0.10)",
    countdownBorder: "rgba(255,255,255,0.10)",
    highlightCard: "rgba(255,255,255,0.10)",
  };
}

function buildSceneVisualSystem(layout = "generic", preview = {}, display = {}, directives = {}) {
  const accent = preview?.palette?.accent || directives?.visual?.accent || "";
  const colorSystem = buildSceneColorSystem(layout, preview, accent);
  if (layout === "hero-tension") {
    return {
      layout,
      composition: "split-spotlight",
      surface: "glass-panel",
      titleScale: "display-xl",
      titleMaxWidth: "90%",
      leftPanelWeight: "dominant",
      rightPanelWeight: "support",
      chipStyle: "soft-pill",
      countdownStyle: "numeric-cards",
      supportRail: "progress-nodes",
      frameMinHeight: 352,
      accent,
      colorSystem,
    };
  }
  if (layout === "sequence-flow") {
    return {
      layout,
      composition: "stack-flow",
      surface: "soft-grid",
      titleScale: "display-lg",
      titleMaxWidth: "78%",
      stageStyle: "step-cards",
      stageCount: Math.max(3, (display?.stages || []).length || 3),
      stageConnector: true,
      bodyStyle: "caption-card",
      chipStyle: "soft-pill",
      frameMinHeight: 352,
      accent,
      colorSystem,
    };
  }
  if (layout === "conversion-focus") {
    return {
      layout,
      composition: "vertical-focus",
      surface: "promo-stack",
      titleScale: "label-sm",
      benefitStyle: "message-card",
      priceScale: directives?.conversion?.showPrice === false ? "label-sm" : "hero-price",
      priceWeight: "dominant",
      ctaStyle: directives?.conversion?.ctaStyle || "full-primary",
      ctaSize: directives?.conversion?.ctaPlacement === "after-emotion" ? "md" : "xl",
      showPrice: directives?.conversion?.showPrice !== false,
      divider: true,
      chipStyle: "soft-pill",
      frameMinHeight: 320,
      accent,
      colorSystem,
    };
  }
  return {
    layout,
    composition: "generic",
    surface: "default",
    titleScale: "display-md",
    chipStyle: "soft-pill",
    frameMinHeight: Number(display?.frameMinHeight) || 280,
    accent,
    colorSystem,
  };
}

function buildAnimationPlan(family = "", context = {}) {
  const {
    theme = "generic",
    accent = "#EA580C",
    tokens = {},
    scores = {},
  } = context;

  if (family === "atmosphere-focus") {
    return [
      {
        target: "moon-core",
        label: "月核呼吸",
        role: "primary-atmosphere",
        preset: theme === "midautumn" ? "moon-breath" : "soft-float",
        durationMs: 2800,
        delayMs: 0,
        loop: true,
        emphasis: "soft",
        segments: [
          { preset: "fade-up", durationMs: 520, delayMs: 0, loop: false },
          { preset: theme === "midautumn" ? "moon-breath" : "soft-float", durationMs: 2800, delayMs: 520, loop: true },
        ],
      },
      {
        target: "halo-rings",
        label: "月晕扩散",
        role: "ambient-layer",
        preset: theme === "midautumn" ? "halo-pulse" : "glow-pulse",
        durationMs: 2800,
        delayMs: 220,
        loop: true,
        emphasis: "soft",
        segments: [
          { preset: "fade-switch", durationMs: 460, delayMs: 220, loop: false },
          { preset: theme === "midautumn" ? "halo-pulse" : "glow-pulse", durationMs: 2800, delayMs: 680, loop: true },
        ],
      },
      {
        target: "cloud-layer",
        label: "云层缓移",
        role: "secondary-atmosphere",
        preset: "drift-x",
        durationMs: 6400,
        delayMs: 0,
        loop: true,
        emphasis: "ambient",
        segments: [
          { preset: "fade-switch", durationMs: 900, delayMs: 0, loop: false },
          { preset: "drift-x", durationMs: 6400, delayMs: 900, loop: true },
        ],
      },
      {
        target: "headline",
        label: "标题轻浮动",
        role: "reading-anchor",
        preset: "float-y",
        durationMs: 2400,
        delayMs: 320,
        loop: true,
        emphasis: "controlled",
        segments: [
          { preset: "fade-up", durationMs: 560, delayMs: 320, loop: false },
          { preset: "float-y", durationMs: 2400, delayMs: 880, loop: true },
        ],
      },
    ];
  }

  if (family === "reveal-focus") {
    return [
      {
        target: "gift-box-base",
        label: "礼盒基座落位",
        role: "stage-base",
        preset: "settle-in",
        durationMs: 420,
        delayMs: 0,
        loop: false,
        emphasis: "controlled",
        segments: [
          { preset: "settle-in", durationMs: 420, delayMs: 0, loop: false },
        ],
      },
      {
        target: "gift-lid",
        label: "盒盖开启",
        role: "reveal-trigger",
        preset: "hinge-open",
        durationMs: 720,
        delayMs: 260,
        loop: true,
        emphasis: "focused",
        segments: [
          { preset: "fade-switch", durationMs: 240, delayMs: 260, loop: false },
          { preset: "hinge-open", durationMs: 720, delayMs: 500, loop: true },
        ],
      },
      {
        target: "gift-label",
        label: "限定标签上浮",
        role: "reveal-content",
        preset: "rise-fade",
        durationMs: 860,
        delayMs: 420,
        loop: true,
        emphasis: "focused",
        segments: [
          { preset: "fade-up", durationMs: 480, delayMs: 420, loop: false },
          { preset: "rise-fade", durationMs: 860, delayMs: 900, loop: true },
        ],
      },
      {
        target: "glow",
        label: "暖金高光",
        role: "ambient-layer",
        preset: "glow-pulse",
        durationMs: 2400,
        delayMs: 0,
        loop: true,
        emphasis: "soft",
        segments: [
          { preset: "fade-switch", durationMs: 320, delayMs: 0, loop: false },
          { preset: "glow-pulse", durationMs: 2400, delayMs: 320, loop: true },
        ],
      },
    ];
  }

  if (family === "conversion-focus") {
    const gentleFestival = theme === "midautumn" || scores?.urgency < 1;
    return [
      {
        target: "benefit-card",
        label: gentleFestival ? "礼遇信息建立" : "利益点建立",
        role: "message-anchor",
        preset: "fade-up",
        durationMs: gentleFestival ? 520 : 360,
        delayMs: 0,
        loop: false,
        emphasis: "controlled",
        segments: [
          { preset: "fade-up", durationMs: gentleFestival ? 520 : 360, delayMs: 0, loop: false },
        ],
      },
      {
        target: "cta-button",
        label: gentleFestival ? "按钮轻呼吸" : "CTA 强化",
        role: "action-guidance",
        preset: gentleFestival ? "gentle-pulse" : "cta-float",
        durationMs: gentleFestival ? 2600 : 2200,
        delayMs: gentleFestival ? 520 : 260,
        loop: true,
        emphasis: gentleFestival ? "soft" : "strong",
        segments: [
          { preset: "fade-up", durationMs: gentleFestival ? 480 : 320, delayMs: gentleFestival ? 520 : 260, loop: false },
          { preset: gentleFestival ? "gentle-pulse" : "cta-float", durationMs: gentleFestival ? 2600 : 2200, delayMs: gentleFestival ? 1000 : 580, loop: true },
        ],
      },
      {
        target: "cta-shine",
        label: gentleFestival ? "微光扫过" : "扫光强调",
        role: "action-accent",
        preset: "shine-sweep",
        durationMs: 2800,
        delayMs: 880,
        loop: true,
        emphasis: gentleFestival ? "ambient" : "focused",
        segments: [
          { preset: "shine-sweep", durationMs: 2800, delayMs: 880, loop: true },
        ],
      },
      ...(tokens?.priceText && !gentleFestival ? [{
        target: "price-text",
        label: "价格轻弹",
        role: "conversion-anchor",
        preset: "price-pop",
        durationMs: 1800,
        delayMs: 220,
        loop: true,
        emphasis: "focused",
        segments: [
          { preset: "fade-up", durationMs: 280, delayMs: 220, loop: false },
          { preset: "price-pop", durationMs: 1800, delayMs: 500, loop: true },
        ],
      }] : []),
    ];
  }

  if (family === "sequence-flow") {
    return [
      {
        target: "stage-highlight",
        label: "阶段高亮滑移",
        role: "order-guide",
        preset: "stage-shift",
        durationMs: 3800,
        delayMs: 0,
        loop: true,
        emphasis: "controlled",
        segments: [
          { preset: "fade-switch", durationMs: 300, delayMs: 0, loop: false },
          { preset: "stage-shift", durationMs: 3800, delayMs: 300, loop: true },
        ],
      },
      {
        target: "stage-cards",
        label: "步骤卡片脉冲",
        role: "reading-rhythm",
        preset: "card-pulse",
        durationMs: 3000,
        delayMs: 240,
        loop: true,
        emphasis: "controlled",
        segments: [
          { preset: "fade-up", durationMs: 360, delayMs: 240, loop: false },
          { preset: "card-pulse", durationMs: 3000, delayMs: 600, loop: true },
        ],
      },
      {
        target: "body-copy",
        label: "说明文本递进",
        role: "information-guide",
        preset: "fade-switch",
        durationMs: 2200,
        delayMs: 320,
        loop: true,
        emphasis: "soft",
        segments: [
          { preset: "fade-up", durationMs: 400, delayMs: 320, loop: false },
          { preset: "fade-switch", durationMs: 2200, delayMs: 720, loop: true },
        ],
      },
    ];
  }

  if (family === "hero-tension") {
    return [
      {
        target: "headline",
        label: "主标题入场",
        role: "primary-focus",
        preset: "fade-up",
        durationMs: 320,
        delayMs: 0,
        loop: false,
        emphasis: "focused",
        segments: [
          { preset: "fade-up", durationMs: 320, delayMs: 0, loop: false },
        ],
      },
      {
        target: "countdown",
        label: "倒计时跳动",
        role: "urgency-anchor",
        preset: "countdown-tick",
        durationMs: 1800,
        delayMs: 280,
        loop: true,
        emphasis: "strong",
        segments: [
          { preset: "fade-switch", durationMs: 260, delayMs: 280, loop: false },
          { preset: "countdown-tick", durationMs: 1800, delayMs: 540, loop: true },
        ],
      },
      {
        target: "progress-rail",
        label: "进度牵引",
        role: "reading-guide",
        preset: "rail-glow",
        durationMs: 2200,
        delayMs: 0,
        loop: true,
        emphasis: "controlled",
        segments: [
          { preset: "fade-switch", durationMs: 260, delayMs: 0, loop: false },
          { preset: "rail-glow", durationMs: 2200, delayMs: 260, loop: true },
        ],
      },
    ];
  }

  return [
    {
      target: "scene-root",
      label: "基础浮动",
      role: "default",
      preset: "soft-float",
      durationMs: 2400,
      delayMs: 0,
      loop: true,
      emphasis: "soft",
      segments: [
        { preset: "fade-up", durationMs: 360, delayMs: 0, loop: false },
        { preset: "soft-float", durationMs: 2400, delayMs: 360, loop: true },
      ],
    },
  ];
}

function compileHeroScene(tokens, theme, accent, scores) {
  const animationPlan = buildAnimationPlan("hero-tension", { theme, accent, tokens, scores });
  const preview = {
    layout: "hero-tension",
    palette: buildPalette(theme, accent, tokens.themeTokens),
    badge: tokens.badgeText,
    headline: tokens.headline,
    subline: scores.urgency ? "关键时点已进入首屏" : tokens.benefitText,
    countdownLabel: scores.urgency ? "距离主场爆发" : "主题节奏",
    countdown: scores.urgency ? tokens.countdown : [],
    chips: tokens.infoChips,
  };
  const display = buildPreviewDisplay("hero-tension", preview, tokens.directives || {});
  return {
    name: scores.urgency >= scores.atmosphere ? "时效窗口牵引" : "主题主视觉进场",
    scene: "首屏主标题 / 主利益点建立区",
    layers: [
      "顶部标签与主题信息先建立识别",
      scores.urgency ? "中部时效或关键数字形成第一注意力" : "中部主题标题形成第一注意力",
      "底部进度/强调条持续维持阅读牵引",
    ],
    timeline: scores.urgency
      ? "0-300ms 建立主标题与标签，300-1200ms 强调时效数字并维持低频循环"
      : "0-360ms 建立主标题，360ms 后用弱循环维持注意力",
    durationMs: scores.urgency ? 1800 : 2200,
    easing: "cubic-bezier(0.22,1,0.36,1)",
    purpose: scores.urgency
      ? "先把时间窗口和主利益点打进视野，让用户立即知道现在是关键动作时点。"
      : "先建立主题视觉中心，让用户在情绪锚点上停留后再往下读取信息。",
    animationPlan,
    config: {
      analysis: { family: "hero-tension", focus: scores.urgency ? "urgency" : "atmosphere" },
      preview: {
        ...preview,
        display,
        visualSystem: buildSceneVisualSystem("hero-tension", preview, display, tokens.directives || {}),
      },
    },
    compiled: { status: "compiled", renderer: "design-plan-css-motion-v2", output: "browser-preview", componentType: "semantic-motion", loop: true },
    type: "semantic-motion",
  };
}

function compileSequenceScene(tokens, theme, accent, scores) {
  const animationPlan = buildAnimationPlan("sequence-flow", { theme, accent, tokens, scores });
  const preview = {
    layout: "sequence-flow",
    palette: buildPalette(theme, accent, tokens.themeTokens),
    eyebrow: scores.stage ? "Stage Narrative" : "Reading Flow",
    title: scores.stage ? "从预热到转化，一路解释清楚" : "让信息按顺序被理解",
    body: scores.stage ? tokens.stageDescription : "用动态顺序把重点内容逐步送到用户眼前。",
    stages: tokens.stages,
    chips: tokens.infoChips,
  };
  const display = buildPreviewDisplay("sequence-flow", preview, tokens.directives || {});
  return {
    name: scores.stage >= scores.rhythm ? "活动节奏分段切换" : "信息顺序递进切换",
    scene: "阶段导航 / 信息阅读顺序说明区",
    layers: [
      "阶段或信息标签按顺序切换",
      "高亮滑块持续推进当前焦点",
      "说明卡与补充 chips 随阶段同步变化",
    ],
    timeline: "0-320ms 建立阶段条，320-1800ms 依次切换主要阶段并循环说明节奏",
    durationMs: 2400,
    easing: "easeInOutCubic",
    purpose: "把复杂信息拆成顺序清晰的节奏流，降低理解成本并保持页面活性。",
    animationPlan,
    config: {
      analysis: { family: "sequence-flow", focus: scores.stage >= scores.rhythm ? "stage" : "rhythm" },
      preview: {
        ...preview,
        display,
        visualSystem: buildSceneVisualSystem("sequence-flow", preview, display, tokens.directives || {}),
      },
    },
    compiled: { status: "compiled", renderer: "design-plan-css-motion-v2", output: "browser-preview", componentType: "semantic-motion", loop: true },
    type: "semantic-motion",
  };
}

function compileConversionScene(tokens, theme, accent) {
  const gentleFestival = theme === "midautumn" || tokens?.directives?.conversion?.ctaPlacement === "after-emotion";
  const animationPlan = buildAnimationPlan("conversion-focus", { theme, accent, tokens, scores: { urgency: gentleFestival ? 0 : 2 } });
  const preview = {
    layout: "conversion-focus",
    palette: buildPalette(theme, accent, tokens.themeTokens),
    badge: tokens.benefitBadge,
    eyebrow: gentleFestival ? "礼遇引导" : "利益点先建立",
    headline: gentleFestival ? "中秋礼遇入口" : "",
    benefitText: tokens.benefitText,
    priceText: tokens.priceText,
    ctaText: tokens.ctaText,
    chips: tokens.infoChips,
  };
  const display = buildPreviewDisplay("conversion-focus", preview, tokens.directives || {});
  return {
    name: gentleFestival ? "礼遇信息与行动引导" : "利益点与 CTA 收口",
    scene: gentleFestival ? "礼遇信息 / 行动引导区" : "价格利益点 / 行动按钮区",
    layers: [
      gentleFestival ? "礼遇标签先温和出现" : "优惠标签先入场",
      gentleFestival ? "礼遇信息和限定文案成为主视觉焦点" : "价格或利益点成为主视觉焦点",
      gentleFestival ? "CTA 用低振幅强调完成邀请式收口" : "CTA 按钮通过脉冲与扫光完成收口",
    ],
    timeline: gentleFestival
      ? "0-300ms 建立礼遇标签，300-920ms 强化限定信息与行动入口，之后进入低频循环"
      : "0-240ms 建立利益点，240-720ms 强化价格与按钮，720ms 后进入循环提醒",
    durationMs: gentleFestival ? 1800 : 1600,
    easing: gentleFestival ? "cubic-bezier(0.22,1,0.36,1)" : "easeOutBack",
    purpose: gentleFestival
      ? "在氛围和礼遇信息建立之后，用更温和的方式引导用户进入下一步动作。"
      : "在用户理解优惠后，把视线收束到价格与 CTA，形成明确的转化动作。",
    animationPlan,
    config: {
      analysis: { family: "conversion-focus", focus: gentleFestival ? "gentle-conversion" : "conversion" },
      preview: {
        ...preview,
        display,
        visualSystem: buildSceneVisualSystem("conversion-focus", preview, display, tokens.directives || {}),
      },
    },
    compiled: { status: "compiled", renderer: "design-plan-css-motion-v2", output: "browser-preview", componentType: "semantic-motion", loop: true },
    type: "semantic-motion",
  };
}

function compileAtmosphereScene(tokens, theme, accent, scores) {
  const animationPlan = buildAnimationPlan("atmosphere-focus", { theme, accent, tokens, scores });
  const preview = {
    layout: "atmosphere-focus",
    palette: buildPalette(theme, accent, tokens.themeTokens),
    badge: tokens.badgeText,
    headline: tokens.headline,
    subline: tokens.benefitText,
    chips: tokens.infoChips,
  };
  const display = buildPreviewDisplay("atmosphere-focus", preview, tokens.directives || {});
  return {
    name: scores.premium ? "氛围层级呼吸" : "主题情绪氛围建立",
    scene: "主视觉背景 / 情绪装饰区",
    layers: [
      "光晕或漂浮元素缓慢呼吸",
      "主标题保持低频浮动",
      "辅助标签维持氛围节奏",
    ],
    timeline: "0-500ms 建立氛围主体，500ms 后进入低频循环",
    durationMs: 2600,
    easing: "easeInOutSine",
    purpose: "先建立主题情绪锚点，再把阅读注意力引向后续信息层级。",
    animationPlan,
    config: {
      analysis: { family: "atmosphere-focus", focus: scores.premium ? "premium" : "atmosphere" },
      preview: {
        ...preview,
        display,
        visualSystem: buildSceneVisualSystem("atmosphere-focus", preview, display, tokens.directives || {}),
      },
    },
    compiled: { status: "compiled", renderer: "design-plan-css-motion-v2", output: "browser-preview", componentType: "semantic-motion", loop: true },
    type: "semantic-motion",
  };
}

function compileRevealScene(tokens, theme, accent) {
  const animationPlan = buildAnimationPlan("reveal-focus", { theme, accent, tokens, scores: {} });
  const preview = {
    layout: "reveal-focus",
    palette: buildPalette(theme, accent, tokens.themeTokens),
    badge: tokens.badgeText,
    revealLabel: tokens.priceText,
    headline: tokens.headline,
    ctaText: tokens.ctaText,
  };
  const display = buildPreviewDisplay("reveal-focus", preview, tokens.directives || {});
  return {
    name: "重点内容揭示",
    scene: "礼盒 / 惊喜 / 主商品揭示区",
    layers: [
      "主体容器先稳定落位",
      "重点内容由遮挡下方上浮揭示",
      "辅助标签与按钮补充行动方向",
    ],
    timeline: "0-420ms 建立容器，420-1100ms 重点内容上浮揭示，之后维持弱循环",
    durationMs: 2200,
    easing: "cubic-bezier(0.22,1,0.36,1)",
    purpose: "用揭示动作制造内容出现的记忆点，让重点信息更有被感知的瞬间。",
    animationPlan,
    config: {
      analysis: { family: "reveal-focus", focus: "gift" },
      preview: {
        ...preview,
        display,
        visualSystem: buildSceneVisualSystem("reveal-focus", preview, display, tokens.directives || {}),
      },
    },
    compiled: { status: "compiled", renderer: "design-plan-css-motion-v2", output: "browser-preview", componentType: "semantic-motion", loop: true },
    type: "semantic-motion",
  };
}

function buildTokens(query = "", brief = {}, title = "", scores = {}, directives = {}, context = {}) {
  const readableTitle = toReadableTitle(query, brief, title) || query || "动态视觉方案";
  const countdownSource = (context?.intentProfile?.avoid || []).includes("countdown-pressure")
    ? []
    : (pickFirstRegex(joinedBriefText(query, brief, title), [
    { re: /618/, value: ["00", "18", "36"] },
    { re: /双11|11\.11/, value: ["01", "11", "11"] },
    { re: /情人/, value: ["02", "14", "00"] },
  ]) || ["00", "08", "20"]);
  const stages = buildStageLabels(query, brief, title, directives, context);
  return {
    query,
    brief,
    title,
    directives,
    badgeText: buildMotionBadgeText(query, title, brief, directives, context),
    headline: readableTitle,
    benefitBadge: pickFirstRegex(joinedBriefText(query, brief, title), [
      { re: /满减/, value: "每满300减50" },
      { re: /券|用券/, value: "领券再省" },
      { re: /囤货/, value: "囤货更值" },
    ]) || buildMotionBadgeText(query, title, brief, directives, context),
    benefitText: buildBenefitText(query, brief, title, directives, context),
    priceText: buildPriceText(query, brief, title, directives, context),
    ctaText: buildMotionCtaText(query, title, brief, directives, context),
    infoChips: buildInfoChips(query, brief, title, directives, context),
    stages,
    stageDescription: stages.join(" → "),
    countdown: countdownSource,
    accent: buildMotionAccent(query, title, brief, directives, context),
    themeTokens: context?.specBundle?.merged?.tokens || {},
  };
}

function compileScene(family, tokens, theme, scores) {
  if (family === "hero-tension") return compileHeroScene(tokens, theme, tokens.accent, scores);
  if (family === "sequence-flow") return compileSequenceScene(tokens, theme, tokens.accent, scores);
  if (family === "conversion-focus") return compileConversionScene(tokens, theme, tokens.accent);
  if (family === "reveal-focus") return compileRevealScene(tokens, theme, tokens.accent);
  return compileAtmosphereScene(tokens, theme, tokens.accent, scores);
}

export function buildMotionSolution(query = "", brief = {}, generated = []) {
  const { scores, specBundle, enhancement, intentProfile, scenePlan: plannedScenes } = buildMotionGenerationContext(query, brief, brief?.title || "");
  const dominant = topEntries(scores, 3);
  const generatedScenePlan = generated.map((item) => ({
    name: item.name,
    type: item.type,
    scene: item.scene,
    why: item.purpose,
  }));
  const approachMap = {
    urgency: "先建立时效窗口",
    conversion: "再把注意力收束到利益点与 CTA",
    stage: "同步用阶段切换解释顺序",
    atmosphere: "先建立情绪氛围锚点",
    clarity: "再把重点层级快速讲清",
    gift: "再通过揭示动作放大记忆点",
    premium: "全程保持克制但有质感的运动节奏",
    rhythm: "通过强弱变化制造记忆节拍",
  };
  const principlesMap = {
    urgency: "时间窗口必须先于细节信息被看见",
    conversion: "利益点与按钮要成为最终视觉收口",
    stage: "复杂流程用顺序切换降低理解成本",
    atmosphere: "情绪建立先于信息堆叠",
    clarity: "信息层级必须稳定且可扫读",
    gift: "揭示动作只服务重点内容出现",
    premium: "避免廉价抖动，保持节奏克制",
    rhythm: "用频率变化建立视觉记忆点",
  };

  return {
    recommendedApproach: intentProfile?.primaryGoal === "festival-atmosphere"
      ? "先建立中秋情绪氛围，再揭示礼盒/礼遇内容，最后以后置且温和的 CTA 收束。"
      : dominant.map((key) => approachMap[key]).filter(Boolean).join("，") + "。",
    summary: intentProfile?.primaryGoal === "festival-atmosphere"
      ? "当前方案围绕“festival-atmosphere / gift-reveal / gentle-conversion”组织动效语义，再编译为本次需求专属的网页动效场景。"
      : `当前方案围绕“${dominant.join(" / ")}”组织动效语义，再编译为本次需求专属的网页动效场景。`,
    principles: intentProfile?.primaryGoal === "festival-atmosphere"
      ? [
        "情绪建立先于信息堆叠",
        "礼盒/礼遇揭示先于 CTA 强调",
        "CTA 以后置邀请式方式出现",
      ]
      : dominant.map((key) => principlesMap[key]).filter(Boolean),
    planner: plannedScenes?.plan || [],
    scenePlan: generatedScenePlan,
    specsApplied: specBundle?.applied || [],
    enhancersApplied: enhancement?.appliedEnhancers || [],
    reviewNotes: enhancement?.reviewNotes || [],
  };
}

export function buildMotionScenes(query = "", brief = {}, title = "", motionTexts = []) {
  const { scores, theme, specBundle, enhancement, intentProfile, scenePlan } = buildMotionGenerationContext(query, brief, title);
  const tokens = buildTokens(query, brief, title, scores, enhancement?.directives || {}, {
    theme,
    specBundle,
    intentProfile,
  });
  const families = scenePlan?.families || buildSceneFamilies(scores, specBundle?.merged?.scenePriority || []);
  const scenes = families.map((family) => compileScene(family, tokens, theme, scores));

  if (Array.isArray(motionTexts) && motionTexts.length) {
    scenes.forEach((scene, index) => {
      if (!motionTexts[index]) return;
      scene.layers = Array.from(new Set([motionTexts[index], ...(scene.layers || [])]));
    });
  }

  return scenes.map((scene, index) => ({
    ...scene,
    durationMs: clamp(specBundle?.merged?.timingHints?.[scene?.config?.analysis?.family] || scene.durationMs || 1800, 480, 4000),
    config: {
      ...(scene.config || {}),
      analysis: {
        ...(scene.config?.analysis || {}),
        order: index + 1,
        theme,
        signals: scores,
        intentProfile,
        planner: scenePlan?.plan?.[index] || null,
        specsApplied: specBundle?.applied || [],
        enhancersApplied: enhancement?.appliedEnhancers || [],
        directives: enhancement?.directives || {},
      },
    },
  }));
}
