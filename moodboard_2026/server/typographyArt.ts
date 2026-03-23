import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readSimpleEnvFile(filePath: string): Record<string, string> {
  try {
    if (!fs.existsSync(filePath)) return {};
    const text = fs.readFileSync(filePath, "utf-8");
    const result: Record<string, string> = {};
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

function getApiConfig() {
  const designPlanEnv = readSimpleEnvFile(path.resolve(__dirname, "..", "..", "env.local"));
  return {
    GEMINI_API_URL: designPlanEnv.VITE_GEMINI_IMAGE_API_URL || "https://modelservice.jdcloud.com/v1/images/gemini_flash/generations",
    GEMINI_API_KEY: designPlanEnv.VITE_GEMINI_API_KEY || "",
    JIMENG_API_URL: designPlanEnv.VITE_JIMENG_IMAGE_API_URL || "https://modelservice.jdcloud.com/v1/imageEdit/generations",
    JIMENG_API_KEY: designPlanEnv.VITE_JIMENG_API_KEY || designPlanEnv.VITE_GEMINI_API_KEY || "",
  };
}

async function postJson(url: string, apiKey: string, body: unknown) {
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
  let data: any = null;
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

function ensureDataUrl(imageData: string, mimeType = "image/jpeg") {
  const trimmed = (imageData || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `data:${mimeType};base64,${trimmed}`;
}

function extractGeminiImage(data: any): string | null {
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

function extractJimengImage(data: any): string | null {
  if (Array.isArray(data?.data) && data.data[0]) {
    const item = data.data[0];
    if (item.b64_json) return ensureDataUrl(item.b64_json, "image/jpeg");
    if (item.url) return item.url;
  }
  return null;
}

export async function generateTypographyArt(prompt: string) {
  const trimmedPrompt = String(prompt || "").trim();
  if (!trimmedPrompt) {
    return { status: 400, body: { error: "prompt is required" } };
  }

  const { GEMINI_API_URL, GEMINI_API_KEY, JIMENG_API_URL, JIMENG_API_KEY } = getApiConfig();
  if (!GEMINI_API_KEY && !JIMENG_API_KEY) {
    return { status: 503, body: { error: "Typography image API keys are not configured" } };
  }

  const [geminiResult, doubaoResult] = await Promise.allSettled([
    postJson(GEMINI_API_URL, GEMINI_API_KEY, {
      model: "Gemini 3-Pro-Image-Preview",
      contents: { role: "USER", parts: [{ text: trimmedPrompt }] },
      generation_config: { response_modalities: ["TEXT", "IMAGE"] },
      stream: false,
    }),
    postJson(JIMENG_API_URL, JIMENG_API_KEY, {
      model: "doubao-seedream-4-5-251128",
      prompt: trimmedPrompt,
      size: "2K",
      sequential_image_generation: "disabled",
      response_format: "b64_json",
      watermark: true,
    }),
  ]);

  return {
    status: 200,
    body: {
      gemini:
        geminiResult.status === "fulfilled"
          ? { url: extractGeminiImage(geminiResult.value) }
          : { error: String((geminiResult as PromiseRejectedResult).reason?.message || (geminiResult as PromiseRejectedResult).reason || "生成失败") },
      doubao:
        doubaoResult.status === "fulfilled"
          ? { url: extractJimengImage(doubaoResult.value) }
          : { error: String((doubaoResult as PromiseRejectedResult).reason?.message || (doubaoResult as PromiseRejectedResult).reason || "生成失败") },
    },
  };
}
