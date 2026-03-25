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

function unique(values = []) {
  return Array.from(new Set(values.filter(Boolean).map((item) => String(item).trim()).filter(Boolean)));
}

function topEntries(obj = {}, count = 3) {
  return Object.entries(obj)
    .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
    .slice(0, count)
    .map(([key]) => key);
}

function deriveGenericIntent(scores = {}, text = "") {
  const dominant = topEntries(scores, 3);
  const goalMap = {
    urgency: "time-window",
    conversion: "conversion",
    stage: "stage-explanation",
    atmosphere: "theme-atmosphere",
    clarity: "clarity-first",
    gift: "reveal",
    premium: "premium-expression",
    rhythm: "rhythm-memory",
  };

  const emotionTone = [];
  if (scores.atmosphere >= 2) emotionTone.push("immersive");
  if (scores.premium >= 1.5) emotionTone.push("premium");
  if (scores.urgency >= 2) emotionTone.push("urgent");
  if (!emotionTone.length) emotionTone.push("clear");

  const motionDirectives = [];
  if (scores.urgency >= 2) motionDirectives.push("fast-entry");
  if (scores.stage >= 2) motionDirectives.push("guided-sequence");
  if (scores.gift >= 2) motionDirectives.push("focused-reveal");
  if (scores.atmosphere >= 2) motionDirectives.push("low-frequency-breathing");
  if (!motionDirectives.length) motionDirectives.push("clear-focus-entry");

  const avoid = [];
  if (scores.clarity >= 2) avoid.push("information-overlap");
  if (scores.premium >= 2) avoid.push("cheap-bounce");
  if (!avoid.length) avoid.push("meaningless-loop");

  return {
    primaryGoal: goalMap[dominant[0]] || "clarity-first",
    secondaryGoal: goalMap[dominant[1]] || "",
    conversionStyle: scores.conversion >= 2 ? "direct" : "controlled",
    readingMode: scores.atmosphere >= scores.conversion ? "immersive-first" : "conversion-first",
    emotionTone,
    visualAnchors: unique([
      /礼盒|开盒|礼赠/.test(text) ? "gift-box" : "",
      /标题|主视觉|Hero/i.test(text) ? "hero-headline" : "",
      scores.conversion >= 2 ? "benefit-card" : "",
    ]),
    motionDirectives,
    avoid,
    preferredSceneFamilies: unique([
      scores.atmosphere >= 2 ? "atmosphere-focus" : "",
      scores.gift >= 2 ? "reveal-focus" : "",
      scores.stage >= 2 ? "sequence-flow" : "",
      scores.conversion >= 2 ? "conversion-focus" : "",
      scores.urgency >= 2 ? "hero-tension" : "",
    ]),
    sceneAvoid: unique([
      scores.atmosphere >= 2 && scores.urgency < 1.5 ? "hard-urgency" : "",
    ]),
  };
}

export function parseMotionQueryIntent({ query = "", brief = {}, title = "", scores = {}, specBundle = {}, enhancement = {} } = {}) {
  const text = joinedBriefText(query, brief, title);
  const theme = specBundle?.theme || "generic";
  const genericIntent = deriveGenericIntent(scores, text);

  if (theme === "midautumn") {
    const briefMotion = Array.isArray(brief?.strategy?.motion) ? brief.strategy.motion.join(" ") : "";
    const visualAnchors = unique([
      /月|月光|月夜|月晕/.test(text) ? "moon-halo" : "",
      /云|云层/.test(text) ? "cloud-layer" : "",
      /礼盒|礼遇|赠礼/.test(text) ? "gift-box" : "gift-box",
      /桂花|金箔|暖金/.test(text) ? "gold-highlight" : "",
    ]);

    return {
      primaryGoal: "festival-atmosphere",
      secondaryGoal: /礼盒|礼遇|揭示|reveal/i.test(`${text} ${briefMotion}`) ? "gift-reveal" : "gentle-conversion",
      conversionStyle: "gentle",
      readingMode: "immersive-first",
      emotionTone: unique(["warm", "reunion", "premium", /东方|仪式感/.test(text) ? "oriental" : ""]),
      visualAnchors,
      motionDirectives: unique([
        "slow-breathing-glow",
        /云|云层/.test(text) ? "soft-cloud-drift" : "",
        /reveal|揭示|礼盒/.test(`${text} ${briefMotion}`) ? "soft-mask-reveal" : "soft-fade-up",
        "gentle-cta-emphasis",
      ]),
      avoid: unique([
        "countdown-pressure",
        "hard-sell-cta",
        "high-frequency-pop",
        "price-first-dominance",
      ]),
      preferredSceneFamilies: ["atmosphere-focus", "reveal-focus", "conversion-focus"],
      sceneAvoid: ["hero-tension"],
      festivalBadge: "月夜礼遇",
      supportingCopyMode: "emotion-before-offer",
      plannerNotes: [
        "优先建立中秋情绪锚点，再揭示礼盒/礼遇，CTA 最后温和出现。",
        "避免用倒计时、爆发感、强价格感破坏节庆气氛。",
      ],
    };
  }

  const intent = {
    ...genericIntent,
    plannerNotes: unique([
      enhancement?.reviewNotes?.[0] || "",
      genericIntent.readingMode === "immersive-first" ? "先建立情绪锚点，再进入信息层级。" : "先建立利益点，再进入后续说明。",
    ]),
  };

  return intent;
}
