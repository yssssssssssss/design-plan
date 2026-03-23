#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportThemeTokensForRun } from './lib/theme-token-export.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, '..');
const moodboardDir = path.join(skillDir, 'moodboard_2026');

async function main() {
  const runId = process.argv[2];
  if (!runId) {
    console.error('Usage: node skills/design-plan/scripts/export-theme-tokens.mjs <runId>');
    process.exit(1);
  }

  const historyDir = path.join(skillDir, 'history', runId);
  const publicDirs = [
    path.join(moodboardDir, 'client', 'public', 'history', runId),
    path.join(moodboardDir, 'dist', 'public', 'history', runId),
  ];

  exportThemeTokensForRun({ historyDir, runId, publicDirs });
  console.log(`[theme-tokens] exported for ${runId}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
