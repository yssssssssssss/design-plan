#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runUiUxProMaxMotionSkill } from "./lib/ui-ux-pro-max-motion.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const registryPath = path.join(rootDir, "motion", "skills", "registry.json");

function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function matchSkill(skill = {}, payload = {}) {
  const match = skill?.match || {};
  if (match.businessType && match.businessType !== payload.businessType) return false;
  if (match.theme && match.theme !== payload.theme) return false;
  if (match.queryIncludes && !String(payload.query || "").includes(String(match.queryIncludes))) return false;
  return true;
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function mergeNested(base = {}, patch = {}) {
  const next = { ...base };
  for (const [key, value] of Object.entries(patch || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      next[key] = mergeNested(next[key] || {}, value);
    } else {
      next[key] = value;
    }
  }
  return next;
}

function mergeBoosts(base = {}, patch = {}) {
  const next = { ...base };
  for (const [key, value] of Object.entries(patch || {})) {
    next[key] = Number((((next[key] || 0) + Number(value || 0))).toFixed(2));
  }
  return next;
}

function applyRegistrySkill(skill = {}) {
  return {
    status: "applied",
    appliedSkill: {
      id: skill.id,
      name: skill.name,
      source: skill.source || "local-skill-runner",
    },
    boosts: skill.boosts || {},
    directives: mergeNested({}, skill.directives || {}),
    reviewNotes: Array.isArray(skill.reviewNotes) ? skill.reviewNotes : [],
    evidence: {
      registry: {
        id: skill.id,
        name: skill.name,
      },
    },
  };
}

function runSkill(skill = {}, payload = {}) {
  if ((skill?.source || "") === "ui-ux-pro-max") {
    return runUiUxProMaxMotionSkill(payload);
  }
  return applyRegistrySkill(skill);
}

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const payload = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
const registry = readJson(registryPath, { skills: [] });
const matched = (registry?.skills || []).filter((skill) => matchSkill(skill, payload));

if (!matched.length) {
  process.stdout.write(JSON.stringify({
    appliedSkill: null,
    appliedSkills: [],
    boosts: {},
    directives: {},
    reviewNotes: ["local skill runner：未命中任何 skill。"],
  }, null, 2));
  process.exit(0);
}

const results = matched
  .map((skill) => runSkill(skill, payload))
  .filter((item) => item && item.status !== "unavailable" && item.status !== "no-match");

if (!results.length) {
  process.stdout.write(JSON.stringify({
    appliedSkill: null,
    appliedSkills: [],
    boosts: {},
    directives: {},
    reviewNotes: ["local skill runner：有匹配项，但没有生成可用增强结果。"],
  }, null, 2));
  process.exit(0);
}

const appliedSkills = results.map((item) => item.appliedSkill).filter(Boolean);
const compositeName = appliedSkills.map((item) => item?.name || item?.id).filter(Boolean).join(" + ");
const result = results.reduce((acc, item) => ({
  appliedSkill: acc.appliedSkill,
  appliedSkills,
  boosts: mergeBoosts(acc.boosts, item.boosts || {}),
  directives: mergeNested(acc.directives, item.directives || {}),
  reviewNotes: normalizeArray([...acc.reviewNotes, ...(item.reviewNotes || [])]),
  evidence: {
    ...acc.evidence,
    ...(item.evidence || {}),
  },
}), {
  appliedSkill: {
    id: appliedSkills.length > 1 ? "skill/composite-motion-skill-pipeline" : (appliedSkills[0]?.id || ""),
    name: appliedSkills.length > 1 ? compositeName : (appliedSkills[0]?.name || ""),
    source: appliedSkills.length > 1 ? "composite" : (appliedSkills[0]?.source || ""),
  },
  appliedSkills,
  boosts: {},
  directives: {},
  reviewNotes: [],
  evidence: {},
});

process.stdout.write(JSON.stringify(result, null, 2));
