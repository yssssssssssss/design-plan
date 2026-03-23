import fs from "node:fs";
import path from "node:path";

export function loadDimensionConfig(skillDir) {
  const p = path.join(skillDir, "analysis", "config", "dimensions.json");
  const data = JSON.parse(fs.readFileSync(p, "utf8"));
  return Array.isArray(data?.dimensions) ? data.dimensions : [];
}

export function buildStatusSummary(existing = {}) {
  return {
    generatedAt: new Date().toISOString(),
    dimensions: existing.dimensions || {},
    brief: existing.brief || { status: "pending" },
  };
}

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

export function readJson(p, fallback = null) {
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf8");
}

export function readCsv(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const header = lines[0].split(",");
  const rows = [];
  for (const line of lines.slice(1)) {
    const cols = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQ) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQ = false;
        } else cur += ch;
      } else {
        if (ch === ',') {
          cols.push(cur);
          cur = "";
        } else if (ch === '"') {
          inQ = true;
        } else cur += ch;
      }
    }
    cols.push(cur);
    const obj = {};
    header.forEach((h, idx) => (obj[h] = cols[idx] ?? ""));
    rows.push(obj);
  }
  return rows;
}

export function detectNodeName(query) {
  const q = String(query || "");
  if (q.includes("年货")) return "年货节";
  if (q.includes("开工")) return "开工季";
  if (q.includes("情人")) return "情人节";
  if (q.includes("3.8") || q.includes("38节") || q.includes("三八节") || q.includes("女神节") || q.includes("妇女节")) return "3.8节";
  if (q.includes("出游")) return "出游季";
  if (q.includes("放价")) return "放价季";
  if (q.includes("618")) return "618";
  if (q.includes("清凉")) return "清凉季";
  return q;
}

export function collectResultsSample(results, limit = 12) {
  return results
    .filter((r) => r.image_url || r.page_url)
    .slice(0, limit)
    .map((r) => ({
      site: r.site,
      name: r.name,
      page_url: r.page_url,
      image_url: r.image_url,
    }));
}

export function listKnowledgeFiles(dir) {
  if (!dir || !fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => path.join(dir, name));
}
