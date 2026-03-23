#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson } from "./lib/design-plan-utils.mjs";
import { runAnalysisPipeline } from "./run-analysis-pipeline.mjs";
import { synthesizeBrief } from "./synthesize-brief.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, "..");

async function main() {
  const runId = process.argv[2];
  const dimensionId = process.argv[3];
  const force = process.argv.includes("--force");
  const withBrief = process.argv.includes("--with-brief");

  if (!runId || !dimensionId) {
    console.error("Usage: node skills/design-plan/scripts/run-single-dimension.mjs <runId> <dimensionId> [--force] [--with-brief]");
    process.exit(1);
  }

  const historyDir = path.join(skillDir, "history", runId);
  const context = readJson(path.join(historyDir, "context.json"));
  if (!context) throw new Error(`Missing context.json for run ${runId}`);

  const outputs = await runAnalysisPipeline({
    skillDir,
    historyDir,
    context,
    onlyDimension: dimensionId,
    force,
  });

  if (withBrief) {
    await synthesizeBrief({ skillDir, historyDir, context, outputs });
    console.log(`[single-dimension] Done with brief refresh: ${dimensionId}`);
    return;
  }

  console.log(`[single-dimension] Done: ${dimensionId}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
