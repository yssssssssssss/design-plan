import path from "node:path";
import { collectResultsSample, detectNodeName, writeJson } from "./lib/design-plan-utils.mjs";

export function buildAnalysisContext({ historyDir, meta, results, skipped }) {
  const context = {
    runId: meta.runId,
    query: meta.query,
    nodeName: detectNodeName(meta.query),
    n: meta.n,
    sites: meta.sites || [],
    counts: meta.counts || { results: results.length, skipped: skipped.length },
    resultsSample: collectResultsSample(results, 12),
    skippedSample: skipped.slice(0, 8),
  };

  writeJson(path.join(historyDir, "context.json"), context);
  return context;
}
