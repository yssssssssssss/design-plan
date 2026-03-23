function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = 60 * (((gn - bn) / delta) % 6);
        break;
      case gn:
        h = 60 * ((bn - rn) / delta + 2);
        break;
      default:
        h = 60 * ((rn - gn) / delta + 4);
        break;
    }
  }

  if (h < 0) h += 360;
  return { h, s, l };
}

function hslToRgb({ h, s, l }) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (h % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hp >= 0 && hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  const m = l - c / 2;
  return {
    r: (r1 + m) * 255,
    g: (g1 + m) * 255,
    b: (b1 + m) * 255,
  };
}

function toneToLightness(tone) {
  return clamp(tone / 100, 0, 1);
}

function resolveShift(value, baseHue) {
  return typeof value === 'function' ? value(baseHue) : value;
}

function makeToneHex(
  baseHsl,
  tone,
  {
    hueShift = 0,
    saturationScale = 1,
    minS = 0,
    maxS = 1,
    toneCurve,
    fixedHue,
    fixedS,
  } = {}
) {
  const resolvedHueShift = resolveShift(hueShift, baseHsl.h);
  const h = Number.isFinite(fixedHue)
    ? ((fixedHue % 360) + 360) % 360
    : (baseHsl.h + resolvedHueShift + 360) % 360;
  const scaledS = Number.isFinite(fixedS)
    ? fixedS
    : clamp(baseHsl.s * saturationScale, minS, maxS);
  const s = clamp(scaledS, minS, maxS);
  const mappedTone = typeof toneCurve === 'function' ? toneCurve(tone) : tone;
  const l = toneToLightness(mappedTone);
  return rgbToHex(hslToRgb({ h, s, l }));
}

function buildRolePalette(role, description, baseHsl, tones, options = {}) {
  return {
    role,
    description,
    tones: tones.map((tone) => ({
      tone,
      hex: makeToneHex(baseHsl, tone, options),
    })),
  };
}

export function generateMaterialThemeFromSeed(seedHex, options = {}) {
  const rgb = hexToRgb(seedHex) || hexToRgb('#4666A8');
  const baseHsl = rgbToHsl(rgb);
  const toneSteps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100];
  const {
    secondaryHueShift,
    tertiaryHueShift,
    errorHue = 25,
    errorSaturation = 0.72,
  } = options;

  const inferredSecondaryShift = Number.isFinite(secondaryHueShift)
    ? secondaryHueShift
    : baseHsl.s < 0.18
      ? -4
      : baseHsl.s < 0.4
        ? -6
        : -8;

  const inferredTertiaryShift = Number.isFinite(tertiaryHueShift)
    ? tertiaryHueShift
    : (hue) => {
        if (hue >= 20 && hue <= 75) return 24;
        if (hue >= 76 && hue <= 160) return 32;
        if (hue >= 161 && hue <= 260) return 42;
        return 36;
      };

  const rolePalettes = [
    buildRolePalette('primary', '主色族，承载主题识别与品牌气质。', baseHsl, toneSteps, {
      saturationScale: 1,
      minS: 0.24,
    }),
    buildRolePalette('secondary', '辅助色族，用于支撑层次与次重点。', baseHsl, toneSteps, {
      saturationScale: 0.42,
      hueShift: inferredSecondaryShift,
      minS: 0.12,
      maxS: 0.32,
      toneCurve: (tone) => clamp(tone + (tone >= 80 ? 3 : tone <= 20 ? -2 : 0), 0, 100),
    }),
    buildRolePalette('tertiary', '补充表达色族，用于增加视觉丰富度。', baseHsl, toneSteps, {
      saturationScale: 0.62,
      hueShift: inferredTertiaryShift,
      minS: 0.18,
      maxS: 0.44,
      toneCurve: (tone) => clamp(tone + (tone >= 90 ? 2 : tone <= 20 ? -1 : 0), 0, 100),
    }),
    buildRolePalette('neutral', '中性色族，用于背景与结构层次。', baseHsl, toneSteps, {
      saturationScale: 0.04,
      maxS: 0.04,
    }),
    buildRolePalette('neutral-variant', '带轻微色相倾向的结构色族，用于容器与边界。', baseHsl, toneSteps, {
      saturationScale: 0.08,
      minS: 0.04,
      maxS: 0.08,
    }),
    buildRolePalette('error', '错误语义色族。', baseHsl, toneSteps, {
      fixedHue: errorHue,
      fixedS: errorSaturation,
      minS: 0.56,
      maxS: 0.82,
      toneCurve: (tone) => clamp(tone + (tone >= 90 ? 1 : 0), 0, 100),
    }),
  ];

  const findTone = (role, tone) => rolePalettes.find((item) => item.role === role)?.tones.find((entry) => entry.tone === tone)?.hex || '';

  const lightScheme = {
    primary: findTone('primary', 40),
    onPrimary: findTone('primary', 100),
    primaryContainer: findTone('primary', 90),
    onPrimaryContainer: findTone('primary', 10),
    secondary: findTone('secondary', 40),
    onSecondary: findTone('secondary', 100),
    tertiary: findTone('tertiary', 40),
    onTertiary: findTone('tertiary', 100),
    surface: findTone('neutral', 99),
    onSurface: findTone('neutral', 10),
    surfaceVariant: findTone('neutral-variant', 90),
    onSurfaceVariant: findTone('neutral-variant', 30),
    outline: findTone('neutral-variant', 50),
    error: findTone('error', 40),
    onError: findTone('error', 100),
  };

  const darkScheme = {
    primary: findTone('primary', 80),
    onPrimary: findTone('primary', 20),
    primaryContainer: findTone('primary', 30),
    onPrimaryContainer: findTone('primary', 90),
    secondary: findTone('secondary', 80),
    onSecondary: findTone('secondary', 20),
    tertiary: findTone('tertiary', 80),
    onTertiary: findTone('tertiary', 20),
    surface: findTone('neutral', 10),
    onSurface: findTone('neutral', 90),
    surfaceVariant: findTone('neutral-variant', 30),
    onSurfaceVariant: findTone('neutral-variant', 80),
    outline: findTone('neutral-variant', 60),
    error: findTone('error', 80),
    onError: findTone('error', 20),
  };

  const cssVariables = {
    '--md-sys-color-primary': lightScheme.primary,
    '--md-sys-color-on-primary': lightScheme.onPrimary,
    '--md-sys-color-primary-container': lightScheme.primaryContainer,
    '--md-sys-color-on-primary-container': lightScheme.onPrimaryContainer,
    '--md-sys-color-secondary': lightScheme.secondary,
    '--md-sys-color-on-secondary': lightScheme.onSecondary,
    '--md-sys-color-tertiary': lightScheme.tertiary,
    '--md-sys-color-on-tertiary': lightScheme.onTertiary,
    '--md-sys-color-surface': lightScheme.surface,
    '--md-sys-color-on-surface': lightScheme.onSurface,
    '--md-sys-color-surface-variant': lightScheme.surfaceVariant,
    '--md-sys-color-on-surface-variant': lightScheme.onSurfaceVariant,
    '--md-sys-color-outline': lightScheme.outline,
    '--md-sys-color-error': lightScheme.error,
    '--md-sys-color-on-error': lightScheme.onError,
  };

  return {
    rolePalettes,
    lightScheme,
    darkScheme,
    cssVariables,
  };
}
