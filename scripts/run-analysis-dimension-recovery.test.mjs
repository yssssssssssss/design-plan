import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readJson } from './lib/design-plan-utils.mjs';
import { normalizeDimensionOutput } from './lib/normalize-analysis.mjs';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dp-recover-'));
  const outputPath = path.join(tmp, 'color-strategy.json');

  const previous = {
    colorReasoning: ['old ok'],
    paletteOptions: [
      {
        id: 'user-intent',
        label: '从用户需求出发',
        analysisLens: '完全从用户需求出发',
        reasoning: ['old'],
        palette: {
          systemName: 'Old Theme',
          designIntent: 'old intent',
          colorIntent: { moods: [], brandSignals: [], direction: '' },
          seedColor: { name: '旧玫瑰粉', hex: '#C84B6C', reason: 'old' },
          rolePalettes: [{ role: 'primary', description: 'old', tones: [{ tone: 40, hex: '#C84B6C' }] }],
          lightScheme: { primary: '#C84B6C' },
          darkScheme: { primary: '#E8A2B4' },
          cssVariables: { '--md-sys-color-primary': '#C84B6C' },
          themeModel: { method: 'Material Theme Builder / HCT-inspired' }
        }
      }
    ],
    selectedPaletteId: 'user-intent',
    palette: {
      systemName: 'Old Theme',
      designIntent: 'old intent',
      colorIntent: { moods: [], brandSignals: [], direction: '' },
      seedColor: { name: '旧玫瑰粉', hex: '#C84B6C', reason: 'old' },
      rolePalettes: [{ role: 'primary', description: 'old', tones: [{ tone: 40, hex: '#C84B6C' }] }],
      lightScheme: { primary: '#C84B6C' },
      darkScheme: { primary: '#E8A2B4' },
      cssVariables: { '--md-sys-color-primary': '#C84B6C' },
      themeModel: { method: 'Material Theme Builder / HCT-inspired' }
    }
  };
  fs.writeFileSync(outputPath, JSON.stringify(previous, null, 2));

  const previousOutput = readJson(outputPath, null);
  const previousNormalized = normalizeDimensionOutput('color-strategy', previousOutput);
  const recovered = {
    ...previousNormalized,
    _warning: 'Recovered previous successful output after rerun failed: timeout',
  };

  assert(Array.isArray(recovered.paletteOptions), 'recovered output should include paletteOptions array');
  assert(recovered.paletteOptions.length === 1, 'should keep previous palette options');
  assert(recovered.paletteOptions[0].palette.seedColor.hex === '#C84B6C', 'should preserve previous seed color');
  assert(recovered._warning, 'should annotate recovered output with warning');

  console.log('run-analysis-dimension recovery test passed');
}

run();
