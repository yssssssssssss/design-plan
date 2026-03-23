import fs from "node:fs";
import path from "node:path";

export async function httpJson(url, { method = "GET", headers = {}, body } = {}) {
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${text.slice(0, 500)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    return { _raw: text };
  }
}

export async function httpEventStream(url, { method = "POST", headers = {}, body } = {}) {
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${text.slice(0, 500)}`);
  }
  return text;
}

export function loadAnalysisModelConfig() {
  const p = path.join(process.env.HOME || "", ".openclaw", "openclaw.json");
  const cfg = JSON.parse(fs.readFileSync(p, "utf8"));

  const primaryRef = cfg?.agents?.defaults?.model?.primary || "";
  const [providerName, preferredModelId] = String(primaryRef).split("/");
  const providers = cfg?.models?.providers || {};

  const provider = providerName ? providers?.[providerName] : null;
  if (provider?.baseUrl && provider?.apiKey) {
    const providerModelId = provider?.models?.find?.((m) => m?.id === preferredModelId)?.id || provider?.models?.[0]?.id || preferredModelId;
    return {
      providerName,
      baseUrl: String(provider.baseUrl || "").replace(/\/$/, ""),
      apiKey: provider.apiKey,
      modelId: providerModelId,
      api: provider?.api || provider?.models?.[0]?.api || "chat-completions",
      auth: provider?.auth || "bearer",
      authHeader: provider?.authHeader !== false,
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
      };
    }
  }

  throw new Error("No usable analysis model provider found in ~/.openclaw/openclaw.json");
}

export function safeJsonParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export function readTextIfExists(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return "";
  return fs.readFileSync(filePath, "utf8").trim();
}

export function renderTemplate(template, vars = {}) {
  return String(template || "").replace(/\{\{\s*([a-zA-Z0-9_\.]+)\s*\}\}/g, (_, key) => {
    const value = vars[key];
    if (value === undefined || value === null) return "";
    return String(value);
  });
}

function buildAuthHeaders(cfg) {
  if (!cfg.apiKey) return {};
  if (cfg.auth === "api-key" && cfg.authHeader) {
    return { authorization: `Bearer ${cfg.apiKey}` };
  }
  return { authorization: `Bearer ${cfg.apiKey}` };
}

function extractMessageText(resp) {
  const chatContent = resp?.choices?.[0]?.message?.content;
  if (typeof chatContent === "string") return chatContent;
  if (Array.isArray(chatContent)) {
    const joined = chatContent.map((c) => c?.text || c?.content || "").join("\n").trim();
    if (joined) return joined;
  }

  const outputText = resp?.output_text;
  if (typeof outputText === "string" && outputText.trim()) return outputText;

  const outputs = Array.isArray(resp?.output) ? resp.output : [];
  for (const item of outputs) {
    const content = Array.isArray(item?.content) ? item.content : [];
    for (const part of content) {
      if (typeof part?.text === "string" && part.text.trim()) return part.text;
    }
  }

  return "";
}

function extractSseOutputText(sseText) {
  const lines = String(sseText || "").split(/\r?\n/);
  let buffer = "";
  for (const line of lines) {
    if (!line.startsWith("data: ")) continue;
    const payload = line.slice(6);
    const obj = safeJsonParse(payload);
    if (!obj) continue;
    if (obj?.type === "response.output_text.delta" && typeof obj?.delta === "string") {
      buffer += obj.delta;
    }
  }
  return buffer.trim();
}

export async function callJsonModel({ system, user, temperature = 0.4, maxTokens = 1800 }) {
  const cfg = loadAnalysisModelConfig();
  const baseHeaders = {
    "content-type": "application/json",
    ...buildAuthHeaders(cfg),
  };

  let content = "";
  if (cfg.api === "openai-responses") {
    const sse = await httpEventStream(cfg.baseUrl + "/responses", {
      method: "POST",
      headers: baseHeaders,
      body: {
        model: cfg.modelId,
        temperature,
        max_output_tokens: maxTokens,
        input: [
          { role: "system", content: [{ type: "input_text", text: system }] },
          { role: "user", content: [{ type: "input_text", text: user }] },
        ],
      },
    });
    content = extractSseOutputText(sse);
  } else {
    const resp = await httpJson(cfg.baseUrl + "/chat/completions", {
      method: "POST",
      headers: baseHeaders,
      body: {
        model: cfg.modelId,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature,
        max_tokens: maxTokens,
      },
    });
    content = extractMessageText(resp);
  }

  const parsed = safeJsonParse(content);
  if (!parsed) {
    throw new Error(`Model did not return valid JSON (${cfg.providerName}/${cfg.modelId}). First 500 chars: ` + content.slice(0, 500));
  }
  return parsed;
}
