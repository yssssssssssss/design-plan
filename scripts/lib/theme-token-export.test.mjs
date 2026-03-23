import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exportThemeTokensForRun } from './theme-token-export.mjs';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-tokens-'));
  const historyDir = path.join(tmp, 'history', 'demo-run');
  const publicDir = path.join(tmp, 'public', 'demo-run');
  fs.mkdirSync(historyDir, { recursive: true });

  const brief = {
    title: '情人节',
    palette: {
      systemName: 'Rose Theme',
      designIntent: 'romantic rose',
      seedColor: { name: '玫瑰粉', hex: '#D94B7D', oklch: 'oklch(0.64 0.20 6)', reason: 'romantic' },
      rolePalettes: [
        { role: 'primary', tones: [{ tone: 40, hex: '#A82452' }, { tone: 80, hex: '#EDABC2' }] },
        { role: 'neutral-variant', tones: [{ tone: 90, hex: '#F2E8ED' }] }
      ],
      lightScheme: { primary: '#A82452', onPrimary: '#FFFFFF', surface: '#FEFBFC' },
      darkScheme: { primary: '#EDABC2', onPrimary: '#541229', surface: '#1A1114' },
      themeModel: { method: 'Material Theme Builder / HCT-inspired' }
    }
  };

  fs.writeFileSync(path.join(historyDir, 'brief.json'), JSON.stringify(brief, null, 2));
  exportThemeTokensForRun({ historyDir, runId: 'demo-run', publicDirs: [publicDir] });

  const tokens = JSON.parse(fs.readFileSync(path.join(historyDir, 'tokens', 'theme.tokens.json'), 'utf8'));
  const figma = JSON.parse(fs.readFileSync(path.join(historyDir, 'tokens', 'figma.tokens.json'), 'utf8'));
  const css = fs.readFileSync(path.join(historyDir, 'tokens', 'theme.css'), 'utf8');

  assert(tokens.seed.hex === '#D94B7D', 'seed hex should be exported');
  assert(tokens.ref.primary['40'].$value === '#A82452', 'ref primary tone should be exported');
  assert(tokens.sys.light.primary.$value === '#A82452', 'sys light primary should be exported');
  assert(Array.isArray(figma['$themes']) && figma['$themes'].length === 2, 'figma themes should be exported');
  assert(figma['Theme/Sys/Light'].primary.$value === '#A82452', 'figma light token should be exported');
  assert(css.includes('--sys-color-primary: #A82452;'), 'css variable should be exported');
  assert(fs.existsSync(path.join(publicDir, 'tokens', 'theme.tokens.json')), 'public token file should be exported');

  console.log('theme-token-export tests passed');
}

run();
