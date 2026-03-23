function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null || value === "") return [];
  return [value];
}

function asString(value, fallback = "") {
  if (typeof value === "string") return value;
  if (value === undefined || value === null) return fallback;
  return String(value);
}

function limitString(value, maxLen, fallback = "") {
  const text = asString(value, fallback).trim();
  if (!maxLen || text.length <= maxLen) return text;
  return text.slice(0, maxLen).trim();
}

function limitStringArray(value, { maxItems = Infinity, maxLen = Infinity } = {}) {
  return asArray(value)
    .map((v) => limitString(v, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeHexColor(value, fallback = "") {
  const text = limitString(value, 16).trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(text)) return text.toUpperCase();
  return fallback;
}

export function normalizePalette(palette) {
  const roleOrder = ["primary", "secondary", "tertiary", "neutral", "neutral-variant", "error"];
  const normalizeHex = (value, fallback = "") => normalizeHexColor(value, fallback);
  const normalizeScheme = (scheme) => ({
    primary: normalizeHex(scheme?.primary),
    onPrimary: normalizeHex(scheme?.onPrimary),
    primaryContainer: normalizeHex(scheme?.primaryContainer),
    onPrimaryContainer: normalizeHex(scheme?.onPrimaryContainer),
    secondary: normalizeHex(scheme?.secondary),
    onSecondary: normalizeHex(scheme?.onSecondary),
    tertiary: normalizeHex(scheme?.tertiary),
    onTertiary: normalizeHex(scheme?.onTertiary),
    surface: normalizeHex(scheme?.surface),
    onSurface: normalizeHex(scheme?.onSurface),
    surfaceVariant: normalizeHex(scheme?.surfaceVariant),
    onSurfaceVariant: normalizeHex(scheme?.onSurfaceVariant),
    outline: normalizeHex(scheme?.outline),
    error: normalizeHex(scheme?.error),
    onError: normalizeHex(scheme?.onError),
  });

  const rolePalettes = asArray(palette?.rolePalettes)
    .map((item) => ({
      role: limitString(item?.role, 24),
      description: limitString(item?.description, 48),
      tones: asArray(item?.tones)
        .map((tone) => ({
          tone: Number.isFinite(Number(tone?.tone)) ? Number(tone.tone) : null,
          hex: normalizeHex(tone?.hex),
          oklch: limitString(tone?.oklch, 32),
        }))
        .filter((tone) => tone.tone !== null || tone.hex || tone.oklch)
        .slice(0, 16),
    }))
    .filter((item) => item.role || item.description || (item.tones && item.tones.length))
    .sort((a, b) => {
      const ai = roleOrder.indexOf(a.role);
      const bi = roleOrder.indexOf(b.role);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    })
    .slice(0, 8);

  const cssVariables = Object.fromEntries(
    Object.entries(palette?.cssVariables || {})
      .map(([key, value]) => [limitString(key, 64), normalizeHex(value)])
      .filter(([key, value]) => key && value)
      .slice(0, 24)
  );

  return {
    systemName: limitString(palette?.systemName || palette?.name, 48, "Fallback Theme"),
    designIntent: limitString(palette?.designIntent || palette?.concept, 96),
    colorIntent: {
      moods: limitStringArray(palette?.colorIntent?.moods, { maxItems: 4, maxLen: 16 }),
      brandSignals: limitStringArray(palette?.colorIntent?.brandSignals, { maxItems: 4, maxLen: 16 }),
      direction: limitString(palette?.colorIntent?.direction, 40),
    },
    seedColor: {
      name: limitString(palette?.seedColor?.name, 32),
      hex: normalizeHex(palette?.seedColor?.hex, '#4666A8'),
      oklch: limitString(palette?.seedColor?.oklch, 32),
      reason: limitString(palette?.seedColor?.reason, 64),
    },
    themeModel: {
      method: limitString(palette?.themeModel?.method, 48, "Material Theme Builder / HCT-inspired"),
      accessibility: limitString(palette?.themeModel?.accessibility, 64),
    },
    rolePalettes,
    lightScheme: normalizeScheme(palette?.lightScheme),
    darkScheme: normalizeScheme(palette?.darkScheme),
    cssVariables,
  };
}

function normalizeTypography(typography) {
  const normalizeWeights = (value, fallback = []) => asArray(value).map((v) => Number(v)).filter((n) => Number.isFinite(n)).slice(0, 4);
  const normalizeFont = (font, defaultFamily = "system-ui") => ({
    family: limitString(font?.family, 40, defaultFamily),
    weights: normalizeWeights(font?.weights, []),
  });

  return {
    pairing: limitString(typography?.pairing, 48, "Heading + Body"),
    heading: normalizeFont(typography?.heading),
    body: normalizeFont(typography?.body),
    googleFontsUrl: limitString(typography?.googleFontsUrl, 500),
    options: asArray(typography?.options).map((opt) => ({
      name: limitString(opt?.name, 40),
      why: limitString(opt?.why || opt?.whyItFits, 24),
      whyItFits: limitString(opt?.whyItFits || opt?.why, 24),
      pairing: limitString(opt?.pairing, 48),
      heading: normalizeFont(opt?.heading),
      body: normalizeFont(opt?.body),
      googleFontsUrl: limitString(opt?.googleFontsUrl, 500),
    })).filter((opt) => opt.name || opt.why || opt.whyItFits).slice(0, 3),
  };
}

function canonicalPaletteMeta(index, option = {}) {
  if (index === 0) {
    return {
      id: 'user-intent',
      label: '从用户需求出发',
      analysisLens: '完全从用户需求出发',
    };
  }
  return {
    id: 'commerce-intent',
    label: '结合电商销售特征',
    analysisLens: '用户需求结合电商销售特征',
  };
}

function canonicalizePaletteOptions(options = []) {
  return asArray(options)
    .map((item, index) => ({
      ...normalizePaletteOption(item, index),
      ...canonicalPaletteMeta(index, item),
    }))
    .slice(0, 2);
}

function normalizePaletteOption(option, index = 0) {
  const canonical = canonicalPaletteMeta(index, option);
  return {
    id: canonical.id,
    label: limitString(option?.label, 24, canonical.label),
    analysisLens: limitString(option?.analysisLens, 40, canonical.analysisLens),
    reasoning: limitStringArray(option?.reasoning, { maxItems: 3, maxLen: 32 }),
    palette: normalizePalette(option?.palette),
  };
}

export function normalizeDimensionOutput(dimensionId, data) {
  const safe = data && typeof data === 'object' ? data : {};
  if (safe._error) return safe;

  switch (dimensionId) {
    case 'festival-traits':
      return {
        festivalTraits: limitStringArray(safe.festivalTraits, { maxItems: 5, maxLen: 24 }),
        summary: limitString(safe.summary, 30),
        signals: limitStringArray(safe.signals, { maxItems: 8, maxLen: 16 }),
      };
    case 'audience':
      return {
        audience: limitStringArray(safe.audience, { maxItems: 5, maxLen: 24 }),
        readingContext: limitString(safe.readingContext, 32),
        priorities: limitStringArray(safe.priorities, { maxItems: 5, maxLen: 16 }),
      };
    case 'commerce-strategy':
      return {
        commerceStrategy: limitStringArray(safe.commerceStrategy, { maxItems: 5, maxLen: 28 }),
        informationHierarchy: limitString(safe.informationHierarchy, 32),
        conversionGoal: limitString(safe.conversionGoal, 24),
      };
    case 'color-strategy': {
      const options = canonicalizePaletteOptions(safe.paletteOptions);
      return {
        colorReasoning: limitStringArray(safe.colorReasoning, { maxItems: 3, maxLen: 28 }),
        paletteOptions: options,
        selectedPaletteId: limitString(safe.selectedPaletteId, 24, options[0]?.id || 'user-intent'),
        palette: normalizePalette(safe.palette || options[0]?.palette),
      };
    }
    case 'typography-strategy':
      return {
        typographyReasoning: limitStringArray(safe.typographyReasoning, { maxItems: 3, maxLen: 28 }),
        typography: normalizeTypography(safe.typography),
      };
    default:
      return safe;
  }
}

export function normalizeBriefOutput(brief, nodeName = "") {
  const safe = brief && typeof brief === 'object' ? brief : {};
  const analysis = safe.analysisProcess && typeof safe.analysisProcess === 'object' ? safe.analysisProcess : {};

  return {
    title: limitString(safe.title, 48, nodeName || "设计简报"),
    strategy: {
      coreMindset: limitString(safe.strategy?.coreMindset, 32),
      visualTone: limitString(safe.strategy?.visualTone, 32),
      shapeLanguage: limitString(safe.strategy?.shapeLanguage, 32),
      materialLight: limitString(safe.strategy?.materialLight, 32),
      motion: limitStringArray(safe.strategy?.motion, { maxItems: 3, maxLen: 20 }),
      copyTone: limitString(safe.strategy?.copyTone, 24),
      typographyLayout: limitString(safe.strategy?.typographyLayout, 32),
      scenarioFocus: limitString(safe.strategy?.scenarioFocus, 32),
      enKeywords: limitStringArray(safe.strategy?.enKeywords, { maxItems: 6, maxLen: 20 }),
    },
    analysisProcess: {
      festivalTraits: limitStringArray(analysis.festivalTraits, { maxItems: 5, maxLen: 24 }),
      audience: limitStringArray(analysis.audience, { maxItems: 5, maxLen: 24 }),
      commerceStrategy: limitStringArray(analysis.commerceStrategy, { maxItems: 5, maxLen: 28 }),
      colorReasoning: limitStringArray(analysis.colorReasoning, { maxItems: 3, maxLen: 28 }),
      typographyReasoning: limitStringArray(analysis.typographyReasoning, { maxItems: 3, maxLen: 28 }),
      evidenceFromAssets: asArray(analysis.evidenceFromAssets).map((item) => ({
        site: limitString(item?.site, 24),
        page_url: limitString(item?.page_url, 500),
        image_url: limitString(item?.image_url, 500),
        whyRelevant: limitString(item?.whyRelevant, 32),
      })).filter((item) => item.site || item.page_url || item.image_url || item.whyRelevant).slice(0, 3),
    },
    paletteOptions: canonicalizePaletteOptions(safe.paletteOptions),
    selectedPaletteId: limitString(safe.selectedPaletteId, 24, 'user-intent') === 'commerce-intent' ? 'commerce-intent' : 'user-intent',
    palette: normalizePalette(safe.palette),
    typography: normalizeTypography(safe.typography),
    keywords: limitStringArray(safe.keywords, { maxItems: 8, maxLen: 20 }),
    philosophy: limitString(safe.philosophy, 32),
  };
}
