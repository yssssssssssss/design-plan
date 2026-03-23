import path from "node:path";
import { readJson, writeJson, loadDimensionConfig, buildStatusSummary } from "./lib/design-plan-utils.mjs";
import { runAnalysisPipeline } from "./run-analysis-pipeline.mjs";
import { synthesizeBrief } from "./synthesize-brief.mjs";

export async function resumeAnalysisRun({ skillDir, historyDir }) {
  const context = readJson(path.join(historyDir, "context.json"));
  if (!context) throw new Error(`Missing context.json for ${historyDir}`);

  const outputs = await runAnalysisPipeline({ skillDir, historyDir, context, force: false });
  const brief = await synthesizeBrief({ skillDir, historyDir, context, outputs });

  const statusPath = path.join(historyDir, "analysis", "status.json");
  const status = buildStatusSummary(readJson(statusPath, {}));
  status.brief = { status: "done", updatedAt: new Date().toISOString() };
  status.order = loadDimensionConfig(skillDir).map((d) => ({ id: d.id, dependsOn: d.dependsOn || [] }));
  writeJson(statusPath, status);

  console.log(`[resume] Done`);
  return { context, outputs, brief };
}
