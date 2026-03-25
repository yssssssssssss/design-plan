function unique(values = []) {
  return Array.from(new Set(values.filter(Boolean)));
}

function buildScoreFamilies(scores = {}) {
  const families = [];
  if ((scores.atmosphere || 0) >= 2) families.push("atmosphere-focus");
  if ((scores.gift || 0) >= 2) families.push("reveal-focus");
  if ((scores.stage || 0) >= 2 || (scores.rhythm || 0) >= 2) families.push("sequence-flow");
  if ((scores.conversion || 0) >= 2) families.push("conversion-focus");
  if ((scores.urgency || 0) >= 2) families.push("hero-tension");
  return families;
}

function toSceneGoal(family = "", intentProfile = {}) {
  const map = {
    "atmosphere-focus": intentProfile?.primaryGoal === "festival-atmosphere"
      ? "建立节庆情绪锚点"
      : "建立主题情绪与主视觉氛围",
    "reveal-focus": "揭示礼盒/重点内容",
    "sequence-flow": "解释阅读顺序与信息递进",
    "conversion-focus": intentProfile?.conversionStyle === "gentle"
      ? "温和引导行动"
      : "完成利益点与 CTA 收口",
    "hero-tension": "建立首屏强焦点",
  };
  return map[family] || "建立当前场景主焦点";
}

function reorderFamilies(baseFamilies = [], intentProfile = {}) {
  const families = unique(baseFamilies);

  if (intentProfile?.primaryGoal === "festival-atmosphere") {
    const withoutAtmosphere = families.filter((item) => item !== "atmosphere-focus");
    families.splice(0, families.length, "atmosphere-focus", ...withoutAtmosphere);
  }

  if (intentProfile?.secondaryGoal === "gift-reveal") {
    const withoutReveal = families.filter((item) => item !== "reveal-focus");
    const next = ["atmosphere-focus", "reveal-focus"];
    families.splice(0, families.length, ...unique([...next, ...withoutReveal]));
  }

  if (intentProfile?.conversionStyle === "gentle" && families.includes("conversion-focus")) {
    const withoutConversion = families.filter((item) => item !== "conversion-focus");
    families.splice(0, families.length, ...withoutConversion, "conversion-focus");
  }

  return families;
}

export function buildMotionScenePlan({ scores = {}, specBundle = {}, intentProfile = {} } = {}) {
  const specPriority = Array.isArray(specBundle?.merged?.scenePriority) ? specBundle.merged.scenePriority : [];
  const preferred = Array.isArray(intentProfile?.preferredSceneFamilies) ? intentProfile.preferredSceneFamilies : [];
  const scoreFamilies = buildScoreFamilies(scores);

  const avoided = new Set(Array.isArray(intentProfile?.sceneAvoid) ? intentProfile.sceneAvoid : []);

  const preferredOrdered = reorderFamilies(preferred, intentProfile);

  if (preferredOrdered.filter((family) => !avoided.has(family)).length >= 3) {
    const selected = preferredOrdered.filter((family) => !avoided.has(family)).slice(0, 3);
    return {
      families: selected,
      plan: selected.map((family, index) => ({
        order: index + 1,
        family,
        goal: toSceneGoal(family, intentProfile),
        reason: index === 0 ? "作为首个场景承接 query 的主诉求。" : "作为次级场景承接补充诉求。",
        source: "query-intent",
      })),
    };
  }

  let families = unique([
    ...preferredOrdered,
    ...specPriority,
    ...scoreFamilies,
    "sequence-flow",
    "conversion-focus",
  ]).filter((family) => !avoided.has(family));

  families = reorderFamilies(families, intentProfile);

  if (families.length < 3) {
    families = unique([
      ...families,
      "atmosphere-focus",
      "reveal-focus",
      "sequence-flow",
      "conversion-focus",
      "hero-tension",
    ]).filter((family) => !avoided.has(family));
    families = reorderFamilies(families, intentProfile);
  }

  const selected = families.slice(0, 3);

  return {
    families: selected,
    plan: selected.map((family, index) => ({
      order: index + 1,
      family,
      goal: toSceneGoal(family, intentProfile),
      reason: index === 0
        ? "作为首个场景承接 query 的主诉求。"
        : family === "conversion-focus" && intentProfile?.conversionStyle === "gentle"
          ? "保留行动入口，但避免破坏前面的情绪表达。"
          : "作为次级场景承接补充诉求。",
      source: preferred.includes(family)
        ? "query-intent"
        : specPriority.includes(family)
          ? "theme/spec"
          : "score-fallback",
    })),
  };
}
