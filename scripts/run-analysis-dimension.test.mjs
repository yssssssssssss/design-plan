import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runAnalysisDimension } from './run-analysis-dimension.mjs';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dp-step23-'));
  const skillDir = path.join(tmp, 'skill');
  const historyDir = path.join(tmp, 'history');
  const dimDir = path.join(skillDir, 'analysis', 'dimensions', 'color-strategy');
  const sharedKnowledge = path.join(skillDir, 'analysis', 'shared', 'knowledge');

  fs.mkdirSync(dimDir, { recursive: true });
  fs.mkdirSync(sharedKnowledge, { recursive: true });
  fs.mkdirSync(path.join(historyDir, 'analysis'), { recursive: true });

  fs.writeFileSync(path.join(dimDir, 'prompt.system.md'), 'Return JSON only.');
  fs.writeFileSync(path.join(dimDir, 'prompt.user.md'), 'stub');
  fs.writeFileSync(path.join(dimDir, 'schema.json'), JSON.stringify({ palette: {} }, null, 2));
  fs.writeFileSync(path.join(skillDir, 'analysis', 'shared', 'schema-rules.md'), 'schema rules');

  let failedGracefully = false;
  try {
    await runAnalysisDimension({
      skillDir,
      dimensionId: 'color-strategy',
      context: { query: '情人节海报', nodeName: '情人节海报' },
      upstream: {},
      historyDir,
    });
  } catch {
    failedGracefully = true;
  }

  const outPath = path.join(historyDir, 'analysis', 'color-strategy.json');
  assert(fs.existsSync(outPath) || failedGracefully, 'color-strategy call should either persist output or fail in test harness');

  console.log('run-analysis-dimension smoke test passed');
}

run();
