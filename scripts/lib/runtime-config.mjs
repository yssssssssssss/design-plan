import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRootDir = path.resolve(__dirname, "..", "..");

function readSimpleEnvFile(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return {};
    const text = fs.readFileSync(filePath, "utf8");
    const out = {};
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const idx = line.indexOf("=");
      if (idx <= 0) continue;
      const key = line.slice(0, idx).trim();
      let value = line.slice(idx + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
}

function toNumber(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function detectDefaultPlaywrightChannel() {
  const candidates = [
    "/Applications/Google Chrome.app",
    "/Applications/Google Chrome Dev.app",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
  ];
  return candidates.some((candidate) => fs.existsSync(candidate)) ? "chrome" : "";
}

export function getProjectRootDir() {
  return defaultRootDir;
}

export function loadProjectEnv(rootDir = defaultRootDir) {
  const envFiles = [
    path.join(rootDir, ".env"),
    path.join(rootDir, ".env.local"),
    path.join(rootDir, "env.local"),
  ];
  const merged = {};
  for (const file of envFiles) {
    Object.assign(merged, readSimpleEnvFile(file));
  }
  return {
    ...merged,
    ...Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== undefined)),
  };
}

export function getRuntimeConfig(rootDir = defaultRootDir) {
  const env = loadProjectEnv(rootDir);
  return {
    rootDir,
    env,
    browser: {
      defaultDriver: env.DESIGN_PLAN_BROWSER_DRIVER || "playwright",
      cdpUrl: env.DESIGN_PLAN_BROWSER_CDP_URL || env.CDP_URL || "http://127.0.0.1:18800",
      playwrightChannel: env.DESIGN_PLAN_PLAYWRIGHT_CHANNEL || detectDefaultPlaywrightChannel(),
      playwrightHeadless: toBool(env.DESIGN_PLAN_PLAYWRIGHT_HEADLESS, false),
      playwrightUserDataDir: env.DESIGN_PLAN_PLAYWRIGHT_USER_DATA_DIR || "",
      waitAfterNavigateMs: toNumber(env.DESIGN_PLAN_BROWSER_INITIAL_WAIT_MS, 5000),
      waitBetweenShotsMs: toNumber(env.DESIGN_PLAN_BROWSER_WAIT_MS, 3000),
    },
    analysis: {
      providerName: env.DESIGN_PLAN_MODEL_PROVIDER || env.ANALYSIS_MODEL_PROVIDER || "",
      baseUrl: env.DESIGN_PLAN_MODEL_BASE_URL || env.ANALYSIS_MODEL_BASE_URL || "",
      apiKey: env.DESIGN_PLAN_MODEL_API_KEY || env.ANALYSIS_MODEL_API_KEY || "",
      modelId: env.DESIGN_PLAN_MODEL_ID || env.ANALYSIS_MODEL_ID || "",
      api: env.DESIGN_PLAN_MODEL_API || env.ANALYSIS_MODEL_API || "",
      auth: env.DESIGN_PLAN_MODEL_AUTH || env.ANALYSIS_MODEL_AUTH || "",
      authHeader: env.DESIGN_PLAN_MODEL_AUTH_HEADER || env.ANALYSIS_MODEL_AUTH_HEADER || "",
    },
    image: {
      geminiApiUrl: env.VITE_GEMINI_IMAGE_API_URL || "",
      geminiApiKey: env.VITE_GEMINI_API_KEY || "",
      jimengApiUrl: env.VITE_JIMENG_IMAGE_API_URL || "",
      jimengApiKey: env.VITE_JIMENG_API_KEY || "",
    },
  };
}

export function loadLegacyOpenClawConfig() {
  const p = path.join(process.env.HOME || "", ".openclaw", "openclaw.json");
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function resolveAnalysisModelConfig(rootDir = defaultRootDir) {
  const runtime = getRuntimeConfig(rootDir);
  const analysis = runtime.analysis;
  if (analysis.baseUrl && analysis.apiKey) {
    return {
      providerName: analysis.providerName || "project-env",
      baseUrl: String(analysis.baseUrl).replace(/\/$/, ""),
      apiKey: analysis.apiKey,
      modelId: analysis.modelId || "",
      api: analysis.api || "openai-responses",
      auth: analysis.auth || "bearer",
      authHeader: analysis.authHeader === "" ? true : toBool(analysis.authHeader, true),
      source: "project-env",
    };
  }

  const cfg = loadLegacyOpenClawConfig();
  if (!cfg) {
    throw new Error(
      "No usable analysis model provider found. Set DESIGN_PLAN_MODEL_BASE_URL / DESIGN_PLAN_MODEL_API_KEY / DESIGN_PLAN_MODEL_ID in env.local or .env.local."
    );
  }

  const primaryRef = cfg?.agents?.defaults?.model?.primary || "";
  const [providerName, preferredModelId] = String(primaryRef).split("/");
  const providers = cfg?.models?.providers || {};

  const provider = providerName ? providers?.[providerName] : null;
  if (provider?.baseUrl && provider?.apiKey) {
    const providerModelId =
      provider?.models?.find?.((m) => m?.id === preferredModelId)?.id || provider?.models?.[0]?.id || preferredModelId;
    return {
      providerName,
      baseUrl: String(provider.baseUrl || "").replace(/\/$/, ""),
      apiKey: provider.apiKey,
      modelId: providerModelId,
      api: provider?.api || provider?.models?.[0]?.api || "chat-completions",
      auth: provider?.auth || "bearer",
      authHeader: provider?.authHeader !== false,
      source: "legacy-openclaw",
    };
  }

  for (const [name, prov] of Object.entries(providers)) {
    if (prov?.baseUrl && prov?.apiKey) {
      return {
        providerName: name,
        baseUrl: String(prov.baseUrl || "").replace(/\/$/, ""),
        apiKey: prov.apiKey,
        modelId: prov?.models?.[0]?.id || "",
        api: prov?.api || prov?.models?.[0]?.api || "chat-completions",
        auth: prov?.auth || "bearer",
        authHeader: prov?.authHeader !== false,
        source: "legacy-openclaw",
      };
    }
  }

  throw new Error(
    "No usable analysis model provider found. Set DESIGN_PLAN_MODEL_BASE_URL / DESIGN_PLAN_MODEL_API_KEY / DESIGN_PLAN_MODEL_ID in env.local or .env.local."
  );
}

export function getImageApiConfig(rootDir = defaultRootDir) {
  const { image } = getRuntimeConfig(rootDir);
  return {
    GEMINI_API_URL: image.geminiApiUrl || "https://modelservice.jdcloud.com/v1/images/gemini_flash/generations",
    GEMINI_API_KEY: image.geminiApiKey || "",
    JIMENG_API_URL: image.jimengApiUrl || "https://modelservice.jdcloud.com/v1/imageEdit/generations",
    JIMENG_API_KEY: image.jimengApiKey || image.geminiApiKey || "",
  };
}
