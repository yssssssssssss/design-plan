import path from "node:path";
import { ensureDir, writeJson, loadDimensionConfig, readJson, buildStatusSummary } from "./lib/design-plan-utils.mjs";
import { runAnalysisDimension } from "./run-analysis-dimension.mjs";

export async function runAnalysisPipeline({ skillDir, historyDir, context, onlyDimension = null, force = false }) {
  const analysisDir = path.join(historyDir, "analysis");
  ensureDir(analysisDir);

  const statusPath = path.join(analysisDir, "status.json");
  const status = buildStatusSummary(readJson(statusPath, {}));
  const dimensionDefs = loadDimensionConfig(skillDir);
  const selectedDefs = onlyDimension
    ? dimensionDefs.filter((d) => d.id === onlyDimension)
    : dimensionDefs;

  if (onlyDimension && !selectedDefs.length) {
    throw new Error(`Unknown dimension: ${onlyDimension}`);
  }

  const outputs = {};
  for (const def of dimensionDefs) {
    const existing = readJson(path.join(analysisDir, `${def.id}.json`), null);
    if (existing && !existing._error) outputs[def.id] = existing;
  }

  for (const def of selectedDefs) {
    const existing = readJson(path.join(analysisDir, `${def.id}.json`), null);
    if (existing && !existing._error && !force) {
      status.dimensions[def.id] = { status: "reused", updatedAt: new Date().toISOString(), dependsOn: def.dependsOn || [] };
      writeJson(statusPath, status);
      continue;
    }

    const upstream = Object.fromEntries((def.dependsOn || []).map((id) => [id, outputs[id]]).filter(([, v]) => v));
    status.dimensions[def.id] = { status: "running", updatedAt: new Date().toISOString(), dependsOn: def.dependsOn || [] };
    writeJson(statusPath, status);

    const result = await runAnalysisDimension({
      skillDir,
      dimensionId: def.id,
      context,
      historyDir,
      upstream,
    });
    outputs[def.id] = result.data;
    status.dimensions[def.id] = {
      status: result.ok ? "done" : "error",
      updatedAt: new Date().toISOString(),
      dependsOn: def.dependsOn || [],
    };
    writeJson(statusPath, status);
  }

  writeJson(path.join(historyDir, "analysis", "index.json"), {
    generatedAt: new Date().toISOString(),
    dimensions: dimensionDefs.map((d) => d.id),
    outputs,
  });

  return outputs;
}
