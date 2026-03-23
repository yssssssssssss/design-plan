#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resumeAnalysisRun } from "./resume-analysis-lib.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, "..");

async function main() {
  const runId = process.argv[2];
  if (!runId) {
    console.error("Usage: node skills/design-plan/scripts/resume-analysis.mjs <runId>");
    process.exit(1);
  }

  const historyDir = path.join(skillDir, "history", runId);
  await resumeAnalysisRun({ skillDir, historyDir });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
