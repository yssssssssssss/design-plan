import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, readJson, writeJson } from './design-plan-utils.mjs';

function pickCover(runId, publicHistoryDir) {
  const screenshotsDir = path.join(publicHistoryDir, 'screenshots');
  if (fs.existsSync(screenshotsDir)) {
    const preferred = ['huaban.search-1.png', 'google_images.search-1.png', 'pinterest.search-1.png', 'zcool.search-1.png'];
    for (const name of preferred) {
      if (fs.existsSync(path.join(screenshotsDir, name))) return `/history/${encodeURIComponent(runId)}/screenshots/${name}`;
    }
    const first = fs.readdirSync(screenshotsDir).find((name) => /\.(png|jpe?g|webp)$/i.test(name));
    if (first) return `/history/${encodeURIComponent(runId)}/screenshots/${first}`;
  }
  return null;
}

export function updateHistoryIndex({ skillDir, moodboardDir }) {
  const historyRoot = path.join(skillDir, 'history');
  const publicHistoryRoot = path.join(moodboardDir, 'client', 'public', 'history');
  const latestDir = path.join(moodboardDir, 'client', 'public', 'design-plan');
  ensureDir(latestDir);

  if (!fs.existsSync(historyRoot)) {
    writeJson(path.join(latestDir, 'runs.json'), { updatedAt: new Date().toISOString(), runs: [] });
    return [];
  }

  const runIds = fs.readdirSync(historyRoot).filter((name) => fs.statSync(path.join(historyRoot, name)).isDirectory()).sort().reverse();
  const runs = [];
  for (const runId of runIds) {
    const historyDir = path.join(historyRoot, runId);
    const publicHistoryDir = path.join(publicHistoryRoot, runId);
    const meta = readJson(path.join(historyDir, 'meta.json'), {});
    const brief = readJson(path.join(historyDir, 'brief.json'), {});
    const preflight = readJson(path.join(historyDir, 'analysis-preflight.json'), null);
    const typographyArt = readJson(path.join(historyDir, 'typography-art.json'), null);
    const strategyVisuals = readJson(path.join(historyDir, 'strategy-visuals.json'), null);
    const skipped = readJson(path.join(historyDir, 'skipped.json'), []);
    const sites = Array.isArray(meta?.sites) ? meta.sites : [];
    const typographyModels = Array.isArray(typographyArt?.models) ? typographyArt.models : [];

    runs.push({
      runId,
      query: meta?.query || '',
      title: brief?.title || meta?.query || runId,
      createdAt: meta?.createdAt || fs.statSync(historyDir).mtime.toISOString(),
      updatedAt: fs.statSync(historyDir).mtime.toISOString(),
      counts: meta?.counts || null,
      sites,
      siteCount: sites.length,
      driver: meta?.driver || null,
      analysisReady: Boolean(preflight?.ok),
      skippedCount: Array.isArray(skipped) ? skipped.length : 0,
      hasTypographyArt: typographyModels.some((item) => item?.url),
      typographyModelCount: typographyModels.filter((item) => item?.url).length,
      hasStrategyVisuals: Boolean(strategyVisuals && (strategyVisuals?.shapeLanguage || strategyVisuals?.materialLight || strategyVisuals?.motion)),
      cover: pickCover(runId, publicHistoryDir),
    });
  }

  writeJson(path.join(latestDir, 'runs.json'), {
    updatedAt: new Date().toISOString(),
    runs,
  });
  return runs;
}
