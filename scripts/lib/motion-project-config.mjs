import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "../..");
const configPath = path.join(rootDir, "motion", "project.config.json");

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function mergeObjects(base = {}, patch = {}) {
  const next = { ...base };
  for (const [key, value] of Object.entries(patch || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      next[key] = mergeObjects(next[key] || {}, value);
    } else {
      next[key] = value;
    }
  }
  return next;
}

function profileMatches(profile = {}, context = {}) {
  const match = profile?.match || {};
  if (match.businessType && match.businessType !== context.businessType) return false;
  if (match.theme && match.theme !== context.theme) return false;
  if (match.queryIncludes && !String(context.query || "").includes(String(match.queryIncludes))) return false;
  return true;
}

export function loadMotionProjectConfig() {
  return readJson(configPath, {
    version: 1,
    defaults: {
      detection: { businessType: "auto", theme: "auto" },
      specs: { quality: "quality/base", business: "auto", theme: "auto" },
      enhancers: { forceEnable: [], forceDisable: [] },
    },
    profiles: [],
  });
}

export function resolveMotionProjectProfile(context = {}) {
  const config = loadMotionProjectConfig();
  const defaults = config?.defaults || {};
  const matchedProfile = (config?.profiles || []).find((profile) => profileMatches(profile, context)) || null;
  const resolved = mergeObjects(defaults, matchedProfile || {});
  return {
    configPath,
    configVersion: config?.version || 1,
    profileId: matchedProfile?.id || "config/default",
    resolved,
  };
}
