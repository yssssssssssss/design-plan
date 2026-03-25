import { execFileSync } from "node:child_process";

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeString(value, fallback = "") {
  return value === undefined || value === null ? fallback : String(value);
}

function sanitizePayload(payload = {}) {
  return {
    query: safeString(payload.query),
    title: safeString(payload.title),
    businessType: safeString(payload.businessType),
    theme: safeString(payload.theme),
    scores: payload.scores || {},
    specsApplied: normalizeArray(payload.specsApplied),
    registry: payload.registry || {},
    brief: payload.brief || {},
  };
}

function parseSkillResult(raw = "") {
  try {
    const data = JSON.parse(raw);
    return {
      status: "applied",
      appliedSkill: data?.appliedSkill || null,
      appliedSkills: normalizeArray(data?.appliedSkills),
      boosts: data?.boosts || {},
      directives: data?.directives || {},
      reviewNotes: normalizeArray(data?.reviewNotes),
      raw: data,
    };
  } catch (error) {
    return {
      status: "error",
      error: `skills adapter 返回了无法解析的 JSON: ${String(error?.message || error)}`,
      appliedSkill: null,
      appliedSkills: [],
      boosts: {},
      directives: {},
      reviewNotes: [],
      raw: raw || "",
    };
  }
}

export function runMotionSkillsAdapter({ query = "", title = "", brief = {}, scores = {}, specBundle = {}, registry = {}, adapterConfig = {} } = {}) {
  const enabled = adapterConfig?.enabled === true;
  if (!enabled) {
    return {
      status: "disabled",
      mode: adapterConfig?.mode || "command",
      appliedSkill: null,
      appliedSkills: [],
      boosts: {},
      directives: {},
      reviewNotes: [],
    };
  }

  if ((adapterConfig?.mode || "command") !== "command") {
    return {
      status: "unsupported",
      mode: adapterConfig?.mode || "unknown",
      appliedSkill: null,
      appliedSkills: [],
      boosts: {},
      directives: {},
      reviewNotes: [`未支持的 skills adapter mode: ${adapterConfig?.mode}`],
    };
  }

  const command = safeString(adapterConfig?.command);
  if (!command) {
    return {
      status: "misconfigured",
      mode: "command",
      appliedSkill: null,
      appliedSkills: [],
      boosts: {},
      directives: {},
      reviewNotes: ["skills adapter 已启用，但未配置 command。"],
    };
  }

  const payload = sanitizePayload({
    query,
    title,
    brief,
    scores,
    businessType: specBundle?.businessType || "",
    theme: specBundle?.theme || "",
    specsApplied: specBundle?.applied || [],
    registry,
  });

  try {
    const stdout = execFileSync(
      command,
      normalizeArray(adapterConfig?.args).map((item) => safeString(item)),
      {
        input: JSON.stringify(payload),
        encoding: "utf8",
        timeout: Number(adapterConfig?.timeoutMs || 15000),
        maxBuffer: 1024 * 1024,
      },
    );
    return {
      ...parseSkillResult(stdout),
      mode: "command",
      command,
    };
  } catch (error) {
    return {
      status: "error",
      mode: "command",
      command,
      appliedSkill: null,
      appliedSkills: [],
      boosts: {},
      directives: {},
      reviewNotes: [
        `skills adapter 执行失败: ${String(error?.message || error)}`,
      ],
    };
  }
}
