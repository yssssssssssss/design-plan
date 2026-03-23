import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, readJson, writeJson } from './design-plan-utils.mjs';

function kebab(input) {
  return String(input || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function makeToken(value, type = 'color') {
  return { $value: value, $type: type };
}

function buildRefTokens(palette) {
  const ref = {};
  for (const group of asArray(palette?.rolePalettes)) {
    const role = group?.role === 'neutral-variant' ? 'neutral-variant' : kebab(group?.role);
    if (!role) continue;
    ref[role] = {};
    for (const tone of asArray(group?.tones)) {
      if (tone?.tone === undefined || !tone?.hex) continue;
      ref[role][String(tone.tone)] = makeToken(tone.hex);
    }
  }
  return ref;
}

function buildSysTokens(palette) {
  const mapScheme = (scheme = {}) => {
    const out = {};
    for (const [key, value] of Object.entries(scheme || {})) {
      if (!value) continue;
      out[kebab(key)] = makeToken(value);
    }
    return out;
  };

  return {
    light: mapScheme(palette?.lightScheme),
    dark: mapScheme(palette?.darkScheme),
  };
}

function buildCssVariables(palette) {
  const light = palette?.lightScheme || {};
  const dark = palette?.darkScheme || {};
  const lines = [];
  lines.push(':root {');
  for (const [key, value] of Object.entries(light)) {
    if (!value) continue;
    lines.push(`  --sys-color-${kebab(key)}: ${value};`);
  }
  lines.push('}');
  lines.push('');
  lines.push('[data-theme="dark"] {');
  for (const [key, value] of Object.entries(dark)) {
    if (!value) continue;
    lines.push(`  --sys-color-${kebab(key)}: ${value};`);
  }
  lines.push('}');
  lines.push('');
  return lines.join('\n');
}

function buildFigmaTokens(palette, brief = {}, runId = '') {
  const ref = buildRefTokens(palette);
  const sys = buildSysTokens(palette);

  const figma = {
    '$themes': [
      {
        id: `${runId || 'theme'}-light`,
        name: `${palette?.systemName || brief?.title || runId || 'Theme'} / Light`,
        selectedTokenSets: {
          'Theme/Ref': 'enabled',
          'Theme/Sys/Light': 'enabled',
          'Theme/Sys/Dark': 'disabled',
          'Theme/Meta': 'source',
        },
      },
      {
        id: `${runId || 'theme'}-dark`,
        name: `${palette?.systemName || brief?.title || runId || 'Theme'} / Dark`,
        selectedTokenSets: {
          'Theme/Ref': 'enabled',
          'Theme/Sys/Light': 'disabled',
          'Theme/Sys/Dark': 'enabled',
          'Theme/Meta': 'source',
        },
      },
    ],
    'Theme/Ref': ref,
    'Theme/Sys/Light': sys.light,
    'Theme/Sys/Dark': sys.dark,
    'Theme/Meta': {
      seed: makeToken(palette?.seedColor?.hex || ''),
      'theme-name': makeToken(palette?.systemName || brief?.title || runId || 'Theme', 'string'),
      'seed-name': makeToken(palette?.seedColor?.name || '', 'string'),
      'theme-method': makeToken(palette?.themeModel?.method || '', 'string'),
    },
  };

  return figma;
}

export function buildThemeTokenBundle({ brief, runId }) {
  const palette = brief?.palette || {};
  return {
    version: '1.0',
    runId,
    title: brief?.title || runId || 'Theme',
    seed: {
      name: palette?.seedColor?.name || '',
      hex: palette?.seedColor?.hex || '',
      oklch: palette?.seedColor?.oklch || '',
      reason: palette?.seedColor?.reason || '',
    },
    ref: buildRefTokens(palette),
    sys: buildSysTokens(palette),
    meta: {
      systemName: palette?.systemName || '',
      designIntent: palette?.designIntent || '',
      themeModel: palette?.themeModel || {},
    },
  };
}

export function exportThemeTokensForRun({ historyDir, runId, publicDirs = [] }) {
  const briefPath = path.join(historyDir, 'brief.json');
  const brief = readJson(briefPath, {});
  const palette = brief?.palette || {};
  const bundle = buildThemeTokenBundle({ brief, runId });
  const figma = buildFigmaTokens(palette, brief, runId);
  const css = buildCssVariables(palette);

  const tokensDir = path.join(historyDir, 'tokens');
  ensureDir(tokensDir);
  writeJson(path.join(tokensDir, 'theme.tokens.json'), bundle);
  writeJson(path.join(tokensDir, 'figma.tokens.json'), figma);
  fs.writeFileSync(path.join(tokensDir, 'theme.css'), css, 'utf8');

  for (const dir of publicDirs) {
    const publicTokensDir = path.join(dir, 'tokens');
    ensureDir(publicTokensDir);
    writeJson(path.join(publicTokensDir, 'theme.tokens.json'), bundle);
    writeJson(path.join(publicTokensDir, 'figma.tokens.json'), figma);
    fs.writeFileSync(path.join(publicTokensDir, 'theme.css'), css, 'utf8');
  }

  return {
    bundle,
    figma,
    css,
  };
}
