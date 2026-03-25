import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveMotionProjectProfile } from "./motion-project-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "../..");
const motionRoot = path.join(rootDir, "motion");

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function loadFolder(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs.readdirSync(dirPath)
    .filter((name) => name.endsWith(".json"))
    .map((name) => readJson(path.join(dirPath, name), null))
    .filter(Boolean);
}

function detectBusinessType(query = "", brief = {}) {
  const text = [
    query,
    brief?.title || "",
    brief?.philosophy || "",
    brief?.strategy?.coreMindset || "",
    brief?.strategy?.scenarioFocus || "",
    ...(brief?.keywords || []),
  ].join(" ");

  if (/(618|双11|大促|促销|优惠|让利|囤货|满减|用券|电商|会场|下单|转化)/i.test(text)) return "ecommerce";
  return "generic";
}

function detectTheme(query = "", brief = {}, title = "") {
  const text = [query, title, brief?.title || "", brief?.philosophy || "", ...(brief?.keywords || [])].join(" ");
  if (/(618|年中大促|年中促销|满减|用券|囤货)/.test(text)) return "midyearsale";
  if (/(中秋|月|团圆|桂花|赏月)/.test(text)) return "midautumn";
  if (/(情人节|告白|浪漫|甜蜜|礼赠|心动|约会)/.test(text)) return "valentine";
  if (/(年货|春节|新春|红包|礼盒|灯笼|备货)/.test(text)) return "yeargoods";
  return "generic";
}

function mergeRanges(base = {}, patch = {}) {
  return { ...base, ...patch };
}

function mergeSpecBundle(base = {}, patch = {}) {
  return {
    constraints: [...(base.constraints || []), ...(patch.constraints || [])],
    scenePriority: patch.scenePriority || base.scenePriority || [],
    durationMs: mergeRanges(base.durationMs || {}, patch.durationMs || {}),
    intensity: { ...(base.intensity || {}), ...(patch.intensity || {}) },
    layoutRules: { ...(base.layoutRules || {}), ...(patch.layoutRules || {}) },
    signalWeights: { ...(base.signalWeights || {}), ...(patch.signalWeights || {}) },
    layoutBias: { ...(base.layoutBias || {}), ...(patch.layoutBias || {}) },
    copyStyle: { ...(base.copyStyle || {}), ...(patch.copyStyle || {}) },
    tokens: { ...(base.tokens || {}), ...(patch.tokens || {}) },
    contentBias: { ...(base.contentBias || {}), ...(patch.contentBias || {}) },
    timingHints: { ...(base.timingHints || {}), ...(patch.timingHints || {}) },
  };
}

export function resolveMotionSpecBundle(query = "", brief = {}, title = "") {
  const qualitySpecs = loadFolder(path.join(motionRoot, "specs", "quality"));
  const businessSpecs = loadFolder(path.join(motionRoot, "specs", "business"));
  const themeSpecs = loadFolder(path.join(motionRoot, "specs", "themes"));

  const detectedBusinessType = detectBusinessType(query, brief);
  const detectedTheme = detectTheme(query, brief, title);
  const projectProfile = resolveMotionProjectProfile({
    businessType: detectedBusinessType,
    theme: detectedTheme,
    query,
  });
  const forcedBusinessType = projectProfile?.resolved?.detection?.businessType;
  const forcedTheme = projectProfile?.resolved?.detection?.theme;
  const businessType = forcedBusinessType && forcedBusinessType !== "auto" ? forcedBusinessType : detectedBusinessType;
  const theme = forcedTheme && forcedTheme !== "auto" ? forcedTheme : detectedTheme;

  const qualitySpecId = projectProfile?.resolved?.specs?.quality || "quality/base";
  const businessSpecId = projectProfile?.resolved?.specs?.business || "auto";
  const themeSpecId = projectProfile?.resolved?.specs?.theme || "auto";

  const selectedQuality = qualitySpecs.find((item) => item.id === qualitySpecId) || qualitySpecs.find((item) => item.id === "quality/base") || qualitySpecs[0] || {};
  const selectedBusiness = businessSpecId !== "auto"
    ? (businessSpecs.find((item) => item.id === businessSpecId) || {})
    : (businessSpecs.find((item) => item.businessType === businessType) || {});
  const selectedTheme = themeSpecId !== "auto"
    ? (themeSpecs.find((item) => item.id === themeSpecId) || {})
    : (themeSpecs.find((item) => item.theme === theme) || {});

  const merged = mergeSpecBundle(
    mergeSpecBundle(selectedQuality, selectedBusiness),
    selectedTheme,
  );

  return {
    motionRoot,
    businessType,
    theme,
    projectConfig: {
      path: projectProfile?.configPath,
      profileId: projectProfile?.profileId || "config/default",
      detected: {
        businessType: detectedBusinessType,
        theme: detectedTheme,
      },
      resolved: projectProfile?.resolved || {},
    },
    applied: [selectedQuality, selectedBusiness, selectedTheme].filter((item) => item?.id).map((item) => ({
      id: item.id,
      description: item.description || "",
    })),
    merged,
  };
}
