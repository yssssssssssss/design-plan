import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMotionSkillsAdapter } from "./motion-skills-adapter.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "../..");
const enhancersRoot = path.join(rootDir, "motion", "enhancers");
const registryPath = path.join(enhancersRoot, "registry.json");

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function loadRegistry() {
  return readJson(registryPath, { version: 1, defaults: { always: ["enhancer/quality-default"] }, profiles: [{ id: "profile/generic", match: {}, enable: ["enhancer/quality-default"] }] });
}

function loadEnhancerFiles() {
  if (!fs.existsSync(enhancersRoot)) return [];
  return fs.readdirSync(enhancersRoot)
    .filter((name) => name.endsWith(".json"))
    .filter((name) => name !== "registry.json")
    .map((name) => readJson(path.join(enhancersRoot, name), null))
    .filter(Boolean);
}

function profileMatches(profile = {}, context = {}) {
  const match = profile?.match || {};
  if (match.businessType && match.businessType !== context.businessType) return false;
  if (match.theme && match.theme !== context.theme) return false;
  return true;
}

function resolveEnabledEnhancerIds(registry = {}, context = {}) {
  const always = registry?.defaults?.always || [];
  const matchedProfile = (registry?.profiles || []).find((profile) => profileMatches(profile, context)) || null;
  const projectForceEnable = context?.projectConfig?.enhancers?.forceEnable || [];
  const projectForceDisable = new Set(context?.projectConfig?.enhancers?.forceDisable || []);
  const enabled = Array.from(new Set([...always, ...((matchedProfile?.enable) || []), ...projectForceEnable]))
    .filter((id) => !projectForceDisable.has(id));
  return {
    profileId: matchedProfile?.id || "profile/unknown",
    enabledIds: enabled,
  };
}

function mergeNestedDirectives(base = {}, patch = {}) {
  const next = { ...base };
  for (const [key, value] of Object.entries(patch || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      next[key] = mergeNestedDirectives(next[key] || {}, value);
    } else {
      next[key] = value;
    }
  }
  return next;
}

export function enhanceMotionPlan({ query = "", brief = {}, title = "", scores = {}, specBundle = {} } = {}) {
  const registry = loadRegistry();
  const enhancerFiles = loadEnhancerFiles();
  const registrySelection = resolveEnabledEnhancerIds(registry, {
    businessType: specBundle?.businessType || "generic",
    theme: specBundle?.theme || "generic",
    projectConfig: specBundle?.projectConfig?.resolved || {},
  });
  const selectedEnhancers = enhancerFiles.filter((item) => registrySelection.enabledIds.includes(item.id));
  const skillsAdapter = runMotionSkillsAdapter({
    query,
    title,
    brief,
    scores,
    specBundle,
    registry: registrySelection,
    adapterConfig: specBundle?.projectConfig?.resolved?.skillsAdapter || {},
  });

  const mergedBoosts = {};
  const rules = [];
  let mergedDirectives = {};

  for (const item of selectedEnhancers) {
    rules.push(...(item.rules || []));
    Object.assign(mergedBoosts, { ...mergedBoosts, ...(item.boosts || {}) });
    mergedDirectives = mergeNestedDirectives(mergedDirectives, item.directives || {});
  }

  const boostedScores = { ...scores };
  for (const [key, value] of Object.entries(mergedBoosts)) {
    boostedScores[key] = Number(((boostedScores[key] || 0) + value).toFixed(2));
  }
  for (const [key, value] of Object.entries(skillsAdapter?.boosts || {})) {
    boostedScores[key] = Number(((boostedScores[key] || 0) + Number(value || 0)).toFixed(2));
  }

  const specDirectives = {
    hero: {
      keepSingleFocus: specBundle?.merged?.layoutRules?.maxPrimaryFocus === 1,
      emphasis: boostedScores.urgency >= boostedScores.atmosphere ? "time-window" : "headline-anchor",
    },
    sequence: {
      showStages: specBundle?.merged?.layoutBias?.showStages !== false,
      explainOrder: true,
    },
    conversion: {
      ctaPlacement: specBundle?.merged?.layoutBias?.ctaPlacement || "bottom-fixed",
      showPrice: specBundle?.merged?.layoutBias?.showPrice !== false,
      ctaIntensity: specBundle?.merged?.intensity?.ctaEmphasis || "controlled",
    },
  };

  const directives = mergeNestedDirectives(
    mergeNestedDirectives(specDirectives, mergedDirectives),
    skillsAdapter?.directives || {},
  );

  return {
    registry: {
      projectConfigProfileId: specBundle?.projectConfig?.profileId || "config/default",
      profileId: registrySelection.profileId,
      enabledIds: registrySelection.enabledIds,
    },
    skillsAdapter: {
      status: skillsAdapter?.status || "disabled",
      mode: skillsAdapter?.mode || "command",
      command: skillsAdapter?.command || "",
      appliedSkill: skillsAdapter?.appliedSkill || null,
      appliedSkills: skillsAdapter?.appliedSkills || [],
    },
    appliedEnhancers: selectedEnhancers.map((item) => ({
      id: item.id,
      role: item.role || "enhancer",
      description: item.description || "",
    })),
    boostedScores,
    directives,
    reviewNotes: [
      ...rules,
      ...(skillsAdapter?.reviewNotes || []),
      `当前 enhancer registry 已对 ${title || brief?.title || query || "当前需求"} 做质量导向修正。`,
    ],
  };
}
