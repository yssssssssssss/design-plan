import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { generateImageWithGeminiFlash, generateImagesFromWorkflow } from '../../../../geminiImageService';
import { ChevronDown } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

/**
 * 2026 Design Trends Moodboard
 * Design Philosophy: Balance & Resonance
 * - Pantone Cloud Dancer (Pure White) as primary
 * - Bold accent colors: Plum, Jade, Chartreuse, Persimmon
 * - Organic, flowing layout with asymmetric composition
 * - Sensory textures and depth through shadows and gradients
 */

// Data is loaded from public/ at runtime to support history browsing.

// Minimal type for rendering scraped results
interface ResultCard {
  id: string;
  site: string;
  title: string;
  pageUrl: string;
  imageUrl: string;
}

type Meta = {
  runId: string;
  query: string;
  createdAt: string;
  counts?: { results: number; skipped: number };
};

type Latest = { runId: string; updatedAt: string };
type RunListItem = {
  runId: string;
  query?: string;
  title?: string;
  createdAt?: string;
  updatedAt?: string;
  counts?: { results: number; skipped: number } | null;
  sites?: string[];
  siteCount?: number;
  driver?: string | null;
  analysisReady?: boolean;
  skippedCount?: number;
  hasTypographyArt?: boolean;
  typographyModelCount?: number;
  hasStrategyVisuals?: boolean;
  cover?: string | null;
};

type SkippedRow = { site: string; search_url: string; reason: string };

type ResultRow = { site: string; name: string; page_url: string; image_url: string };

type StrategyVisualsSite = {
  siteId?: string;
  site?: string;
  source?: string;
  query?: string;
  note?: string;
  pageUrl?: string;
  shots?: string[];
  screenIndexes?: number[];
  status?: string;
  reason?: string;
};


type GeneratedTypeImage = {
  model: string;
  label: string;
  url?: string;
  error?: string | null;
};

type TypographyArtPayload = {
  prompt?: string | null;
  generatedAt?: string;
  title?: string;
  query?: string;
  models?: GeneratedTypeImage[];
};

type TypographyDirection = {
  label: string;
  tone: string;
  useCase: string;
  headingFamily: string;
  bodyFamily: string;
  headingFallback: string;
  bodyFallback: string;
  rationale: string;
  badge: string;
  headingSize: string;
  headingWeight: number;
  headingTracking: string;
  headingLeading: string;
  kickerSize: string;
  kickerWeight: number;
  bodySize: string;
  bodyWeight: number;
  bodyLeading: string;
  bodyMaxWidth: string;
  layoutMode: 'editorial' | 'conversion' | 'premium';
};

type StrategyVisuals = {
  referenceLayout?: { title?: string; description?: string };
  shapeLanguage?: StrategyVisualsSite & { dribbble?: StrategyVisualsSite; webList?: StrategyVisualsSite[] };
  materialLight?: StrategyVisualsSite & { dribbble?: StrategyVisualsSite; webList?: StrategyVisualsSite[] };
  motion?: {
    prompt?: string;
    specs?: Array<{ id?: string; description?: string }>;
    projectConfig?: {
      path?: string;
      profileId?: string;
      detected?: {
        businessType?: string;
        theme?: string;
      };
      resolved?: Record<string, any>;
    };
    registry?: {
      projectConfigProfileId?: string;
      profileId?: string;
      enabledIds?: string[];
    };
    enhancement?: {
      enhancersApplied?: Array<{ id?: string; role?: string; description?: string }>;
      skillsAdapter?: {
        status?: string;
        mode?: string;
        command?: string;
        appliedSkill?: {
          id?: string;
          name?: string;
          source?: string;
        } | null;
        appliedSkills?: Array<{
          id?: string;
          name?: string;
          source?: string;
        }>;
      };
      reviewNotes?: string[];
      directives?: Record<string, any>;
    };
    intent?: {
      userDemand?: string;
      summary?: string;
      expressionGoals?: string[];
      constraints?: string[];
      specsApplied?: Array<{ id?: string; description?: string }>;
      enhancersApplied?: Array<{ id?: string; role?: string; description?: string }>;
    };
    solution?: {
      recommendedApproach?: string;
      summary?: string;
      principles?: string[];
      specsApplied?: Array<{ id?: string; description?: string }>;
      enhancersApplied?: Array<{ id?: string; role?: string; description?: string }>;
      reviewNotes?: string[];
      scenePlan?: Array<{
        name?: string;
        type?: string;
        scene?: string;
        why?: string;
      }>;
    };
    compiled?: {
      status?: string;
      engine?: string;
      generatedAt?: string;
      scenes?: Array<{
        name: string;
        scene: string;
        layers: string[];
        timeline: string;
        durationMs: number;
        easing: string;
        purpose: string;
        animationPlan?: Array<{
          target?: string;
          label?: string;
          role?: string;
          preset?: string;
          durationMs?: number;
          delayMs?: number;
          loop?: boolean;
          emphasis?: string;
        }>;
        type?: string;
        config?: Record<string, any>;
        compiled?: {
          status?: string;
          renderer?: string;
          output?: string;
          componentType?: string;
          loop?: boolean;
        };
      }>;
    };
    generated?: Array<{
      name: string;
      scene: string;
      layers: string[];
      timeline: string;
      durationMs: number;
      easing: string;
      purpose: string;
      animationPlan?: Array<{
        target?: string;
        label?: string;
        role?: string;
        preset?: string;
        durationMs?: number;
        delayMs?: number;
        loop?: boolean;
        emphasis?: string;
      }>;
      type?: string;
      config?: Record<string, any>;
      compiled?: {
        status?: string;
        renderer?: string;
        output?: string;
        componentType?: string;
        loop?: boolean;
      };
    }>;
  };
};

type Brief = {
  title?: string;
  philosophy?: string;
  keywords?: string[];
  palette?: {
    systemName?: string;
    designIntent?: string;
    colorIntent?: {
      moods?: string[];
      brandSignals?: string[];
      direction?: string;
    };
    seedColor?: {
      name?: string;
      hex?: string;
      oklch?: string;
      reason?: string;
    };
    themeModel?: {
      method?: string;
      accessibility?: string;
    };
    rolePalettes?: Array<{
      role?: string;
      description?: string;
      tones?: Array<{
        tone?: number;
        hex?: string;
        oklch?: string;
      }>;
    }>;
    lightScheme?: Record<string, string>;
    darkScheme?: Record<string, string>;
    cssVariables?: Record<string, string>;
  };
  paletteOptions?: Array<{
    id?: string;
    label?: string;
    analysisLens?: string;
    reasoning?: string[];
    palette?: Brief['palette'];
  }>;
  selectedPaletteId?: string;
  typography?: {
    pairing?: string;
    heading?: { family: string; weights?: number[] };
    body?: { family: string; weights?: number[] };
    googleFontsUrl?: string;
    options?: Array<{
      name: string;
      why: string;
      heading: { family: string; weights?: number[] };
      body: { family: string; weights?: number[] };
      googleFontsUrl: string;
    }>;
  };
  strategy?: {
    coreMindset: string;
    visualTone: string;
    shapeLanguage: string;
    materialLight: string;
    motion: string[];
    copyTone: string;
    typographyLayout: string;
    scenarioFocus: string;
    enKeywords?: string[];
  };
  analysisProcess?: {
    festivalTraits: string[];
    audience: string[];
    commerceStrategy: string[];
    colorReasoning: string[];
    typographyReasoning: string[];
    evidenceFromAssets?: Array<{ site: string; page_url: string; image_url?: string; whyRelevant: string }>;
  };
};

const siteGradient: Record<string, string> = {
  Unsplash: "from-slate-100 to-slate-50",
  Pexels: "from-emerald-100 to-teal-50",
  Pixabay: "from-amber-100 to-orange-50",
  "Color Hunt": "from-purple-100 to-pink-50",
  Designspiration: "from-indigo-100 to-sky-50",
  "Lapa Ninja": "from-fuchsia-100 to-rose-50",
  Siteinspire: "from-cyan-100 to-blue-50",
};

// NOTE: This page was adapted to render a moodboard from design-plan results.csv.
// The original static 2026 trends cards are kept in git history.

const fallbackRolePalettes = [
  {
    role: 'primary',
    description: '主色族，承载主题识别与品牌气质。',
    tones: [
      { tone: 20, hex: '#243A6B', oklch: 'oklch(0.39 0.09 262)' },
      { tone: 40, hex: '#4666A8', oklch: 'oklch(0.54 0.12 262)' },
      { tone: 80, hex: '#C1D1FF', oklch: 'oklch(0.85 0.06 262)' },
      { tone: 95, hex: '#EEF2FF', oklch: 'oklch(0.96 0.02 262)' },
    ],
  },
  {
    role: 'secondary',
    description: '辅助色族，用于支撑层次与次重点。',
    tones: [
      { tone: 30, hex: '#4B5F7A', oklch: 'oklch(0.49 0.05 250)' },
      { tone: 60, hex: '#8798B5', oklch: 'oklch(0.72 0.04 250)' },
      { tone: 90, hex: '#E1E8F4', oklch: 'oklch(0.93 0.01 250)' },
    ],
  },
  {
    role: 'tertiary',
    description: '补充表达色族，用于增加视觉丰富度。',
    tones: [
      { tone: 30, hex: '#6A4F7C', oklch: 'oklch(0.48 0.06 316)' },
      { tone: 70, hex: '#C2A9D4', oklch: 'oklch(0.79 0.05 316)' },
      { tone: 95, hex: '#F6ECFA', oklch: 'oklch(0.96 0.02 316)' },
    ],
  },
  {
    role: 'neutral',
    description: '中性色族，用于背景与结构层次。',
    tones: [
      { tone: 10, hex: '#171C24', oklch: 'oklch(0.23 0.01 255)' },
      { tone: 50, hex: '#6D7480', oklch: 'oklch(0.57 0.01 255)' },
      { tone: 95, hex: '#F1F2F6', oklch: 'oklch(0.97 0.004 255)' },
      { tone: 99, hex: '#FCFCFE', oklch: 'oklch(0.995 0.002 255)' },
    ],
  },
  {
    role: 'neutral-variant',
    description: '带轻微色相倾向的结构色族，用于容器与边界。',
    tones: [
      { tone: 30, hex: '#4D5664', oklch: 'oklch(0.47 0.02 250)' },
      { tone: 80, hex: '#C7CDD8', oklch: 'oklch(0.85 0.01 250)' },
      { tone: 90, hex: '#E4E8EF', oklch: 'oklch(0.93 0.01 250)' },
    ],
  },
  {
    role: 'error',
    description: '错误语义色族。',
    tones: [
      { tone: 40, hex: '#BA1A1A', oklch: 'oklch(0.56 0.2 25)' },
      { tone: 80, hex: '#FFB4AB', oklch: 'oklch(0.84 0.08 25)' },
      { tone: 95, hex: '#FFEDEA', oklch: 'oklch(0.97 0.02 25)' },
    ],
  },
];

type MotionTheme = 'midautumn' | 'valentine' | 'yeargoods' | 'midyearsale' | 'generic';

function inferMotionTheme(brief: Brief | null, meta: Meta | null, strategyVisuals: StrategyVisuals | null): MotionTheme {
  const text = [
    brief?.title || '',
    brief?.philosophy || '',
    brief?.strategy?.coreMindset || '',
    brief?.strategy?.visualTone || '',
    brief?.strategy?.shapeLanguage || '',
    ...(brief?.keywords || []),
    meta?.query || '',
    strategyVisuals?.referenceLayout?.title || '',
  ].join(' ');

  if (/(中秋|月|团圆|桂花|赏月)/.test(text)) return 'midautumn';
  if (/(情人节|告白|浪漫|甜蜜|礼赠|心动|约会)/.test(text)) return 'valentine';
  if (/(年货|春节|新春|红包|礼盒|灯笼|备货)/.test(text)) return 'yeargoods';
  if (/(618|年中大促|年中促销|满减|用券|囤货|爆发期|低价让利)/.test(text)) return 'midyearsale';
  return 'generic';
}

function truncateMotionText(value: any, max = 24) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function localizeMotionText(value: any) {
  const text = String(value || '').trim();
  if (!text) return '';

  const exactMap: Record<string, string> = {
    'E-commerce': '电商促销',
    'Vibrant & Block-based': '高对比块面',
    'Sticky CTA': '悬浮 CTA',
    'Stage Narrative': '节奏叙事',
    'Reading Flow': '阅读顺序',
    'Hero (value prop)': '主利益点',
    'Feature grid/cards (4-6)': '卖点卡片',
    'Use cases or benefits': '利益说明',
    'Social proof or logos': '信任补强',
    'CTA': '行动收口',
  };

  if (exactMap[text]) return exactMap[text];

  let next = text
    .replace(/Hero \(value prop\)/gi, '主利益点')
    .replace(/Feature grid\/cards \(4-6\)/gi, '卖点卡片')
    .replace(/Use cases or benefits/gi, '利益说明')
    .replace(/Social proof or logos/gi, '信任补强')
    .replace(/CTA/gi, '行动收口')
    .replace(/E-commerce/gi, '电商促销')
    .replace(/Vibrant & Block-based/gi, '高对比块面')
    .replace(/Sticky CTA/gi, '悬浮 CTA')
    .replace(/Stage Narrative/gi, '节奏叙事')
    .replace(/Reading Flow/gi, '阅读顺序');

  if (/Clear feature hierarchy\. One key message per card\. Strong CTA repetition\./i.test(text)) {
    next = '单卡单信息，重复强化 CTA 收口。';
  }

  return next;
}

function compactMotionLabel(value: any, max = 10) {
  return truncateMotionText(localizeMotionText(value), max);
}

function buildMotionPreviewModel(item: any) {
  const preview = item?.config?.preview || {};
  if (preview?.display) {
    return {
      palette: preview.palette || {},
      visualSystem: preview.visualSystem || {},
      ...preview.display,
    };
  }
  const directives = item?.config?.analysis?.directives || {};
  const stagesRaw = Array.isArray(preview.stages) ? preview.stages : [];
  const chipsRaw = Array.isArray(preview.chips) ? preview.chips : [];
  const countdown = Array.isArray(preview.countdown) ? preview.countdown : [];

  const stages = stagesRaw
    .map((stage: string) => compactMotionLabel(stage, 8))
    .filter(Boolean)
    .slice(0, 3);

  const chips = chipsRaw
    .map((chip: string) => compactMotionLabel(chip, 10))
    .filter(Boolean)
    .slice(0, 3);

  const badge = compactMotionLabel(preview.badge || directives?.hero?.badgeText || '重点标签', 12);
  const headline = truncateMotionText(preview.headline || item?.name, 14);
  const subline = truncateMotionText(localizeMotionText(preview.subline), 24);
  const body = truncateMotionText(localizeMotionText(preview.body), 34);
  const benefitText = truncateMotionText(localizeMotionText(preview.benefitText), 26);
  const ctaText = truncateMotionText(localizeMotionText(preview.ctaText), 8) || '立即查看';
  const eyebrow = compactMotionLabel(preview.eyebrow || '节奏叙事', 8);
  const revealLabel = compactMotionLabel(preview.revealLabel || '重点内容', 10);
  const countdownLabel = compactMotionLabel(preview.countdownLabel || '核心信息', 10);
  const priceText = truncateMotionText(preview.priceText || '¥299 起', 10);

  return {
    palette: preview.palette || {},
    visualSystem: preview.visualSystem || {},
    badge,
    headline,
    subline,
    body,
    benefitText,
    ctaText,
    eyebrow,
    revealLabel,
    countdownLabel,
    priceText,
    chips,
    stages,
    countdown: countdown.slice(0, 3),
  };
}

function getAnimationStep(item: any, target: string) {
  const steps = Array.isArray(item?.animationPlan) ? item.animationPlan : [];
  return steps.find((step: any) => step?.target === target) || null;
}

function buildAnimationStyle(item: any, target: string, extra: CSSProperties = {}, extraDelayMs = 0): CSSProperties {
  const step = getAnimationStep(item, target);
  if (!step) return extra;

  const presetMap: Record<string, { animationName: string; easing: string }> = {
    'moon-breath': { animationName: 'motionMoonBreath', easing: 'ease-in-out' },
    'halo-pulse': { animationName: 'motionMoonHalo', easing: 'ease-out' },
    'glow-pulse': { animationName: 'motionPulseGlow', easing: 'ease-in-out' },
    'drift-x': { animationName: 'motionCloudDrift', easing: 'ease-in-out' },
    'float-y': { animationName: 'motionTitleFloat', easing: 'ease-in-out' },
    'settle-in': { animationName: 'motionSettleIn', easing: 'cubic-bezier(0.22,1,0.36,1)' },
    'hinge-open': { animationName: 'motionGiftLid', easing: 'cubic-bezier(0.2,0.8,0.2,1)' },
    'rise-fade': { animationName: 'motionGiftRise', easing: 'cubic-bezier(0.2,0.8,0.2,1)' },
    'fade-up': { animationName: 'motionFadeUp', easing: 'cubic-bezier(0.22,1,0.36,1)' },
    'gentle-pulse': { animationName: 'motionGentlePulse', easing: 'ease-in-out' },
    'cta-float': { animationName: 'motionCtaFloat', easing: 'ease-in-out' },
    'shine-sweep': { animationName: 'motionShineSweep', easing: 'ease-in-out' },
    'price-pop': { animationName: 'motionPricePop', easing: 'cubic-bezier(0.2,0.8,0.2,1)' },
    'stage-shift': { animationName: 'motionStageShift', easing: 'ease-in-out' },
    'card-pulse': { animationName: 'motionStageCardPulse', easing: 'ease-in-out' },
    'fade-switch': { animationName: 'motionFadeSwitch', easing: 'ease-in-out' },
    'countdown-tick': { animationName: 'motionCountdownTick', easing: 'cubic-bezier(0.22,1,0.36,1)' },
    'rail-glow': { animationName: 'motionRailGlow', easing: 'ease-in-out' },
    'soft-float': { animationName: 'motionSemanticFloat', easing: 'ease-in-out' },
  };

  const segments = Array.isArray(step?.segments) && step.segments.length
    ? step.segments
    : [{ preset: step?.preset, durationMs: step?.durationMs, delayMs: step?.delayMs, loop: step?.loop }];

  const resolved = segments
    .map((segment: any) => {
      const preset = presetMap[segment?.preset || ''];
      if (!preset) return null;
      return {
        animationName: preset.animationName,
        animationDuration: `${Math.max(120, Number(segment?.durationMs || 0))}ms`,
        animationDelay: `${Math.max(0, Number(segment?.delayMs || 0) + Number(extraDelayMs || 0))}ms`,
        animationTimingFunction: preset.easing,
        animationIterationCount: segment?.loop ? 'infinite' : '1',
        animationFillMode: 'both',
      };
    })
    .filter(Boolean);

  if (!resolved.length) return extra;

  return {
    ...extra,
    animationName: resolved.map((item: any) => item.animationName).join(', '),
    animationDuration: resolved.map((item: any) => item.animationDuration).join(', '),
    animationDelay: resolved.map((item: any) => item.animationDelay).join(', '),
    animationTimingFunction: resolved.map((item: any) => item.animationTimingFunction).join(', '),
    animationIterationCount: resolved.map((item: any) => item.animationIterationCount).join(', '),
    animationFillMode: resolved.map((item: any) => item.animationFillMode).join(', '),
  };
}

function renderSemanticMotionPreview(item: any, motionTheme: MotionTheme) {
  const preview = item?.config?.preview || {};
  const visual = buildMotionPreviewModel(item);
  const palette = visual.palette || preview.palette || {};
  const visualSystem = visual.visualSystem || {};
  const colorSystem = visualSystem?.colorSystem || {};
  const accent = palette.accent || (motionTheme === 'midyearsale' ? '#FF5A36' : '#4666A8');
  const textMuted = colorSystem?.muted || palette.textMuted || 'rgba(255,255,255,0.72)';
  const panelBg = colorSystem?.panelBg || 'rgba(255,255,255,0.10)';
  const panelBgSoft = colorSystem?.panelBgSoft || 'rgba(255,255,255,0.08)';
  const panelBorder = colorSystem?.panelBorder || 'rgba(255,255,255,0.12)';
  const chipBg = colorSystem?.chipBg || 'rgba(255,255,255,0.10)';
  const chipBorder = colorSystem?.chipBorder || 'rgba(255,255,255,0.10)';
  const chipText = colorSystem?.chipText || 'rgba(255,255,255,0.88)';
  const badgeBg = colorSystem?.badgeBg || accent;
  const badgeText = colorSystem?.badgeText || '#FFFFFF';
  const railBase = colorSystem?.railBase || 'rgba(255,255,255,0.14)';
  const railActive = colorSystem?.railActive || accent;
  const divider = colorSystem?.divider || 'rgba(255,255,255,0.10)';
  const ctaStart = colorSystem?.ctaGradientStart || accent;
  const ctaEnd = colorSystem?.ctaGradientEnd || '#FF8A57';
  const ctaText = colorSystem?.ctaText || '#FFFFFF';
  const titleTone = colorSystem?.title || '#FFFFFF';
  const bodyTone = colorSystem?.body || 'rgba(255,255,255,0.92)';
  const priceTone = colorSystem?.priceText || '#FFFFFF';
  const countdownBg = colorSystem?.countdownBg || 'rgba(255,255,255,0.10)';
  const countdownBorder = colorSystem?.countdownBorder || 'rgba(255,255,255,0.10)';
  const highlightCard = colorSystem?.highlightCard || 'rgba(255,255,255,0.10)';

  if (preview.layout === 'hero-tension') {
    const countdown = visual.countdown;
    const chips = visual.chips;
    const titleClass = visualSystem?.titleScale === 'display-xl' ? 'text-[34px] md:text-[38px]' : 'text-[30px]';
    return (
      <div className="relative z-10 flex h-full min-h-[320px] flex-col overflow-hidden rounded-2xl p-5">
        <div className="motion-scene-vignette absolute inset-0" />
        <div className="motion-sale-glow absolute right-0 top-0 h-28 w-28 rounded-full blur-3xl" />
        <div className="relative z-20 inline-flex w-fit items-center rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBg, color: badgeText }}>
          <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
          {visual.badge}
        </div>
        <div className="relative z-10 mt-4 grid flex-1 gap-3 md:grid-cols-[1.4fr_0.8fr]">
          <div className="rounded-[24px] px-5 py-5 backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBg }}>
            <div className={`font-black leading-[1.02] tracking-[-0.05em] ${titleClass}`} style={{ maxWidth: visualSystem?.titleMaxWidth || '90%', color: titleTone }}>
              {visual.headline}
            </div>
            <div className="mt-3 text-sm leading-6" style={{ color: bodyTone }}>{visual.subline}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip: string) => (
                <span key={chip} className="rounded-full px-3 py-1 text-[11px]" style={{ border: `1px solid ${chipBorder}`, backgroundColor: chipBg, color: chipText }}>{chip}</span>
              ))}
            </div>
          </div>
          <div className="rounded-[24px] px-4 py-4 backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBgSoft }}>
            <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: textMuted }}>{visual.countdownLabel}</div>
            {countdown.length ? (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {countdown.map((unit: string, unitIdx: number) => (
                  <div key={`${unit}-${unitIdx}`} className="motion-countdown-chip rounded-2xl py-3 text-center text-[26px] font-black tracking-[-0.04em]" style={{ animationDelay: `${unitIdx * 0.18}s`, border: `1px solid ${countdownBorder}`, backgroundColor: countdownBg, color: titleTone }}>
                    {unit}
                  </div>
                ))}
              </div>
            ) : (
              <div className="motion-title-float mt-4 text-[24px] font-black tracking-[-0.04em]" style={{ color: titleTone }}>{visual.headline}</div>
            )}
            <div className="mt-4 h-1 overflow-hidden rounded-full" style={{ backgroundColor: railBase }}>
              <div className="motion-stage-highlight h-full w-1/2 rounded-full" style={{ backgroundColor: railActive }} />
            </div>
          </div>
        </div>
        <div className="relative z-10 mt-3 rounded-[24px] px-5 py-4 backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBgSoft }}>
          <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: textMuted }}>阅读牵引</div>
          <div className="mt-2 flex items-center gap-3">
            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: titleTone }} />
            <div className="h-[2px] flex-1" style={{ backgroundColor: railBase }} />
            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: railActive }} />
            <div className="h-[2px] flex-1" style={{ backgroundColor: railBase }} />
            <div className="h-2 w-2 rounded-full bg-white/35" />
          </div>
        </div>
      </div>
    );
  }

  if (preview.layout === 'sequence-flow') {
    const stages = visual.stages;
    const chips = visual.chips;
    const titleClass = visualSystem?.titleScale === 'display-lg' ? 'text-[28px] md:text-[30px]' : 'text-[26px]';
    return (
      <div className="relative z-10 flex h-full min-h-[320px] flex-col overflow-hidden rounded-2xl p-5">
        <div className="motion-scene-vignette absolute inset-0" />
        <div className="relative z-10">
          <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: textMuted }}>{visual.eyebrow}</div>
          <div className={`mt-3 font-black leading-[1.08] tracking-[-0.05em] ${titleClass}`} style={{ maxWidth: visualSystem?.titleMaxWidth || '78%', color: titleTone }}>
            {visual.headline || visual.body || item?.name}
          </div>
        </div>
        <div className="relative z-10 mt-5 rounded-[24px] p-3 backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBgSoft }}>
          <div className="relative grid grid-cols-3 gap-3">
            <div className="motion-stage-highlight absolute inset-y-0 left-0 w-[calc(33.333%-8px)] rounded-[18px]" style={{ backgroundColor: highlightCard }} />
            {stages.map((stage: string, idx: number) => (
              <div key={stage} className="relative z-10 rounded-[18px] px-3 py-4" style={{ border: `1px solid ${chipBorder}`, backgroundColor: chipBg }}>
                <div className="text-[10px] uppercase tracking-[0.22em] text-white/45">0{idx + 1}</div>
                <div className="mt-2 text-sm font-semibold leading-5" style={{ color: titleTone }}>{stage}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="motion-stage-card relative z-10 mt-4 rounded-[24px] px-5 py-4 backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBg }}>
          <div className="text-sm leading-6" style={{ color: bodyTone }}>{visual.body}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.map((chip: string) => (
              <span key={chip} className="rounded-full px-3 py-1 text-[11px]" style={{ border: `1px solid ${chipBorder}`, backgroundColor: chipBg, color: chipText }}>{chip}</span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (preview.layout === 'conversion-focus') {
    const chips = visual.chips;
    const priceClass = visualSystem?.priceScale === 'hero-price' ? 'text-[42px] md:text-[48px]' : 'text-[36px]';
    const ctaClass = visualSystem?.ctaSize === 'xl' ? 'py-4 text-base' : 'py-3 text-sm';
    const showPrice = visualSystem?.showPrice !== false;
    if (motionTheme === 'midautumn') {
      return (
        <div className="relative z-10 flex h-full min-h-[300px] flex-col overflow-hidden rounded-2xl p-5">
          <div className="motion-scene-vignette absolute inset-0" />
          <div className="motion-warm-haze absolute inset-x-8 top-8 h-16 rounded-full blur-2xl" />
          <div className="absolute right-8 top-7 h-16 w-16 rounded-full border border-white/15 bg-white/6 blur-md" />
          <div className="relative z-10 inline-flex w-fit items-center rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBgSoft, color: badgeText }}>
            <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
            {visual.badge || '月夜礼遇'}
          </div>
          <div className="relative z-10 mt-4 rounded-[28px] px-5 py-5 backdrop-blur-md" style={buildAnimationStyle(item, 'benefit-card', { border: `1px solid ${panelBorder}`, backgroundColor: panelBg })}>
            <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: textMuted }}>{visual.eyebrow || '礼遇引导'}</div>
            <div className="mt-3 text-[26px] font-black tracking-[-0.05em]" style={{ color: titleTone }}>{visual.headline || '中秋礼遇入口'}</div>
            <div className="mt-3 text-sm leading-7" style={{ color: bodyTone }}>{visual.benefitText}</div>
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.slice(0, 3).map((chip: string) => (
                <span key={chip} className="rounded-full px-3 py-1 text-[11px]" style={{ border: `1px solid ${chipBorder}`, backgroundColor: chipBg, color: chipText }}>{chip}</span>
              ))}
            </div>
            {showPrice ? (
              <div className="mt-5 inline-flex rounded-full px-4 py-2 text-sm font-semibold" style={{ backgroundColor: countdownBg, border: `1px solid ${countdownBorder}`, color: priceTone }}>
                {visual.priceText}
              </div>
            ) : null}
          </div>
          <div className="relative z-10 mt-4 flex items-center gap-3">
            <div className="h-px flex-1" style={{ backgroundColor: divider }} />
            <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: textMuted }}>gentle action</div>
            <div className="h-px flex-1" style={{ backgroundColor: divider }} />
          </div>
          <div className="relative z-10 mt-4 flex justify-start">
            <div className={`motion-cta-button relative rounded-full px-5 text-center font-semibold shadow-[0_18px_40px_rgba(200,74,58,0.18)] ${ctaClass}`} style={buildAnimationStyle(item, 'cta-button', { background: `linear-gradient(135deg, ${ctaStart} 0%, ${ctaEnd} 100%)`, color: ctaText })}>
              <div className="motion-cta-shine" style={buildAnimationStyle(item, 'cta-shine')} />
              <span className="relative z-10">{visual.ctaText || '查看礼盒'}</span>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="relative z-10 flex h-full min-h-[300px] flex-col overflow-hidden rounded-2xl p-5">
        <div className="motion-scene-vignette absolute inset-0" />
        <div className="motion-badge-pop relative z-10 w-fit rounded-full px-4 py-2 text-xs font-semibold shadow-[0_14px_30px_rgba(255,90,54,0.28)]" style={{ backgroundColor: badgeBg, color: badgeText }}>
          {visual.badge || '优惠标签'}
        </div>
        <div className="relative z-10 mt-4 rounded-[24px] px-5 py-5 backdrop-blur-md" style={{ border: `1px solid ${panelBorder}`, backgroundColor: panelBg }}>
          <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: textMuted }}>{visual.eyebrow || '利益点先建立'}</div>
          <div className="mt-3 text-base font-medium leading-7" style={{ color: bodyTone }}>{visual.benefitText}</div>
          {showPrice ? <div className={`motion-price-pop mt-4 font-black tracking-[-0.06em] ${priceClass}`} style={{ color: priceTone }}>{visual.priceText}</div> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.slice(0, 2).map((chip: string) => (
              <span key={chip} className="rounded-full px-3 py-1 text-[11px]" style={{ border: `1px solid ${chipBorder}`, backgroundColor: chipBg, color: chipText }}>{chip}</span>
            ))}
          </div>
        </div>
        <div className="relative z-10 mt-4 h-px" style={{ backgroundColor: divider }} />
        <div className={`motion-cta-button relative z-10 mt-4 rounded-[22px] px-5 text-center font-semibold shadow-[0_18px_40px_rgba(255,90,54,0.28)] ${ctaClass}`} style={{ background: `linear-gradient(135deg, ${ctaStart} 0%, ${ctaEnd} 100%)`, color: ctaText }}>
          <div className="motion-cta-shine" />
          <span className="relative z-10">{visual.ctaText || '立即查看'}</span>
        </div>
      </div>
    );
  }

  if (preview.layout === 'atmosphere-focus') {
    const chips = Array.isArray(preview.chips) ? preview.chips : [];
    if (motionTheme === 'midautumn') {
      return (
        <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
          <div className="motion-scene-vignette absolute inset-0" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_26%,rgba(246,211,109,0.26),rgba(246,211,109,0.08)_22%,rgba(0,0,0,0)_44%)]" />
          <div className="absolute inset-x-10 top-14 h-28 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(246,211,109,0.26) 0%, rgba(246,211,109,0.08) 48%, rgba(0,0,0,0) 100%)' }} />
          <div className="motion-cloud motion-cloud-a" style={buildAnimationStyle(item, 'cloud-layer')} />
          <div className="motion-cloud motion-cloud-b" style={buildAnimationStyle(item, 'cloud-layer', {}, 420)} />
          <div className="motion-cloud motion-cloud-c" style={buildAnimationStyle(item, 'cloud-layer', {}, 760)} />
          <div className="motion-osmanthus motion-osmanthus-a" />
          <div className="motion-osmanthus motion-osmanthus-b" />
          <div className="motion-osmanthus motion-osmanthus-c" />
          <div className="absolute inset-x-0 top-6 text-center text-[11px] uppercase tracking-[0.28em]" style={{ color: textMuted }}>{preview.badge || '月夜礼遇'}</div>
          <div className="motion-moon-core absolute left-1/2 top-12 z-20 h-28 w-28 -translate-x-1/2 rounded-full shadow-[0_0_70px_rgba(246,211,109,0.7)]" style={buildAnimationStyle(item, 'moon-core', { background: 'radial-gradient(circle at 35% 35%, #FFF5CF 0%, #F6D36D 58%, #E7B955 100%)' })} />
          <div className="motion-moon-halo absolute left-1/2 top-[36px] z-10 h-44 w-44 -translate-x-1/2 rounded-full border border-white/35" style={buildAnimationStyle(item, 'halo-rings')} />
          <div className="motion-moon-halo absolute left-1/2 top-[18px] z-10 h-56 w-56 -translate-x-1/2 rounded-full border border-white/18" style={buildAnimationStyle(item, 'halo-rings', {}, 1100)} />
          <div className="absolute inset-x-8 bottom-[84px] h-24 rounded-[999px] blur-3xl" style={{ background: 'linear-gradient(180deg, rgba(246,211,109,0.08), rgba(246,211,109,0.22), rgba(0,0,0,0))' }} />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(180deg,rgba(16,10,8,0),rgba(16,10,8,0.58)_34%,rgba(16,10,8,0.92)_100%)]" />
          <div className="absolute bottom-6 left-1/2 z-30 w-[82%] -translate-x-1/2 rounded-[28px] border border-white/10 bg-white/10 px-5 py-5 text-center backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.16)]">
            <div className="motion-title-float text-[30px] font-bold tracking-[0.04em] text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.22)]" style={buildAnimationStyle(item, 'headline')}>{preview.headline || item?.name}</div>
            <div className="mt-3 text-sm leading-7" style={{ color: textMuted }}>{preview.subline || ''}</div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {chips.slice(0, 3).map((chip: string) => (
                <span key={chip} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] text-white/85">{chip}</span>
              ))}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
        <div className="motion-scene-vignette absolute inset-0" />
        <div className="motion-semantic-orb motion-semantic-orb-a" style={{ background: accent }} />
        <div className="motion-semantic-orb motion-semantic-orb-b" style={{ background: palette.glow || 'rgba(255,255,255,0.18)' }} />
        <div className="motion-semantic-orb motion-semantic-orb-c" style={{ background: 'rgba(255,255,255,0.24)' }} />
        <div className="absolute bottom-6 left-1/2 z-30 w-[78%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-4 text-center backdrop-blur-md">
          <div className="text-xs uppercase tracking-[0.24em]" style={{ color: textMuted }}>{preview.badge || 'Atmosphere'}</div>
          <div className="motion-title-float mt-2 text-2xl font-bold text-white">{preview.headline || item?.name}</div>
          <div className="mt-1 text-sm" style={{ color: textMuted }}>{preview.subline || ''}</div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {chips.slice(0, 3).map((chip: string) => (
              <span key={chip} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] text-white/85">{chip}</span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (preview.layout === 'reveal-focus') {
    if (motionTheme === 'midautumn') {
      return (
        <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
          <div className="motion-scene-vignette absolute inset-0" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_34%,rgba(246,211,109,0.14),rgba(246,211,109,0.04)_24%,rgba(0,0,0,0)_48%)]" />
          <div className="motion-sale-glow absolute bottom-[104px] left-1/2 h-36 w-36 -translate-x-1/2 rounded-full blur-3xl" style={buildAnimationStyle(item, 'glow', { background: 'radial-gradient(circle, rgba(246,211,109,0.38) 0%, rgba(246,211,109,0.1) 55%, rgba(246,211,109,0) 100%)' })} />
          <div className="absolute inset-x-10 bottom-[92px] h-20 rounded-full blur-3xl" style={{ background: 'linear-gradient(90deg, rgba(246,211,109,0.08), rgba(246,211,109,0.2), rgba(246,211,109,0.08))' }} />
          <div className="motion-gift-box absolute bottom-8 left-1/2 z-10 h-28 w-36 -translate-x-1/2 rounded-b-[28px] shadow-[0_30px_70px_rgba(0,0,0,0.34)]" style={buildAnimationStyle(item, 'gift-box-base', { background: `linear-gradient(180deg, ${accent} 0%, #8B2317 100%)` })}>
            <div className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-[#F6C453]" />
            <div className="absolute inset-x-0 top-0 h-6 rounded-t-[18px] bg-white/8" />
          </div>
          <div className="motion-gift-lid absolute bottom-[132px] left-1/2 z-20 h-12 w-40 -translate-x-1/2 rounded-[18px] shadow-[0_22px_40px_rgba(0,0,0,0.22)]" style={buildAnimationStyle(item, 'gift-lid', { background: `linear-gradient(180deg, ${accent} 0%, #9F1818 100%)` })}>
            <div className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-[#F6C453]" />
          </div>
          <div className="motion-gift-product absolute bottom-[172px] left-1/2 z-30 -translate-x-1/2 rounded-full px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_18px_34px_rgba(246,196,83,0.32)]" style={buildAnimationStyle(item, 'gift-label', { backgroundColor: '#F6C453' })}>
            {preview.revealLabel || '中秋限定'}
          </div>
          <div className="motion-osmanthus motion-osmanthus-a" />
          <div className="motion-osmanthus motion-osmanthus-b" />
          <div className="motion-osmanthus motion-osmanthus-c" />
          <div className="absolute bottom-5 left-1/2 z-30 w-[82%] -translate-x-1/2 rounded-[28px] border border-white/10 bg-white/10 px-5 py-5 text-center backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.18)]">
            <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: textMuted }}>{preview.badge || '礼盒揭示'}</div>
            <div className="motion-title-float mt-2 text-[28px] font-bold text-white drop-shadow-[0_10px_24px_rgba(0,0,0,0.22)]" style={buildAnimationStyle(item, 'gift-label', {}, 120)}>{preview.headline || item?.name}</div>
            <div className="mt-2 text-sm leading-6" style={{ color: textMuted }}>礼盒开启后，限定礼遇与主视觉信息被自然感知。</div>
            <div className="mt-3 inline-flex rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold text-white">{preview.ctaText || '查看礼盒'}</div>
          </div>
        </div>
      );
    }
    return (
      <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
        <div className="motion-scene-vignette absolute inset-0" />
        <div className="motion-sale-glow absolute bottom-12 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full blur-3xl" />
        <div className="motion-reveal-box absolute bottom-6 left-1/2 h-20 w-28 -translate-x-1/2 rounded-[22px]" style={{ background: `linear-gradient(180deg, ${accent} 0%, #8B2317 100%)` }} />
        <div className="motion-reveal-card absolute bottom-[96px] left-1/2 -translate-x-1/2 rounded-full px-5 py-2 text-sm font-semibold text-slate-900 shadow-[0_18px_32px_rgba(255,255,255,0.12)]" style={{ backgroundColor: '#F8C86B' }}>
          {preview.revealLabel || '重点内容'}
        </div>
        <div className="absolute bottom-4 left-1/2 z-30 w-[78%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
          <div className="text-xl font-bold text-white">{preview.headline || item?.name}</div>
          <div className="mt-2 inline-flex rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold text-white">{preview.ctaText || '立即查看'}</div>
        </div>
      </div>
    );
  }

  return null;
}

function getMotionSignalMeta(key: string) {
  const map: Record<string, { label: string; desc: string }> = {
    urgency: { label: '时效压力', desc: '强调开抢时点、倒计时、窗口感' },
    conversion: { label: '转化收口', desc: '强调价格、利益点与 CTA 收束' },
    stage: { label: '阶段切换', desc: '强调预热 / 爆发 / 返场等顺序' },
    atmosphere: { label: '氛围建立', desc: '强调情绪锚点和主视觉情绪' },
    clarity: { label: '信息清晰', desc: '强调快读、层级与理解成本' },
    gift: { label: '揭示感', desc: '强调揭晓、开盒、惊喜出现' },
    premium: { label: '质感克制', desc: '强调高级、克制、顺滑节奏' },
    rhythm: { label: '节奏记忆', desc: '强调强弱变化和记忆节拍' },
  };
  return map[key] || { label: key, desc: '' };
}

function getSortedMotionSignals(signals: Record<string, number> | undefined) {
  if (!signals) return [];
  return Object.entries(signals)
    .filter(([, value]) => typeof value === 'number' && value > 0)
    .sort((a, b) => b[1] - a[1]);
}

function localizeAnimationPreset(value: string) {
  const map: Record<string, string> = {
    'moon-breath': '月晕呼吸',
    'halo-pulse': '光晕扩散',
    'glow-pulse': '柔光脉冲',
    'drift-x': '水平缓移',
    'float-y': '轻浮动',
    'settle-in': '落位稳定',
    'hinge-open': '开启揭示',
    'rise-fade': '上浮显现',
    'fade-up': '淡入上浮',
    'gentle-pulse': '轻呼吸',
    'cta-float': 'CTA 浮动',
    'shine-sweep': '扫光划过',
    'price-pop': '价格轻弹',
    'stage-shift': '阶段滑移',
    'card-pulse': '卡片脉冲',
    'fade-switch': '内容切换',
    'countdown-tick': '倒计时跳动',
    'rail-glow': '轨道发光',
    'soft-float': '柔和浮动',
  };
  return map[value] || value;
}

function buildTypographyDirections(brief: Brief | null): TypographyDirection[] {
  if (!brief?.typography) return [];

  const reasoning = [
    ...(brief.analysisProcess?.typographyReasoning || []),
    brief.strategy?.typographyLayout || '',
    brief.strategy?.copyTone || '',
    brief.strategy?.scenarioFocus || '',
  ].join(' ');

  const baseTitle = brief.title || '活动主标题';
  const romantic = /(浪漫|礼赠|柔和|轻仪式|甜美|情绪)/.test(reasoning);
  const conversion = /(转化|促销|行动|价格|限时|快读|扫读|信息密度)/.test(reasoning);
  const premium = /(高级|轻奢|质感|精致|优雅|高对比)/.test(reasoning);

  const directions: TypographyDirection[] = [];

  if (romantic) {
    directions.push({
      label: '情绪氛围型',
      tone: '浪漫、轻仪式感、适合节日标题先入情绪',
      useCase: `${baseTitle} 主标题 / 礼赠文案 / KV 标语`,
      headingFamily: 'Playfair Display',
      bodyFamily: 'Noto Sans SC',
      headingFallback: 'Playfair Display, Georgia, serif',
      bodyFallback: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif',
      rationale: '标题保留优雅曲线和节日感，正文回到高可读中文无衬线，兼顾氛围与移动端清晰度。',
      badge: 'Emotion first',
      headingSize: '40px',
      headingWeight: 700,
      headingTracking: '0.04em',
      headingLeading: '1.08',
      kickerSize: '15px',
      kickerWeight: 600,
      bodySize: '15px',
      bodyWeight: 400,
      bodyLeading: '1.9',
      bodyMaxWidth: '28rem',
      layoutMode: 'editorial',
    });
  }

  if (conversion || directions.length === 0) {
    directions.push({
      label: '电商转化型',
      tone: '信息命中快、价格识别强、适合活动利益点与 CTA',
      useCase: `${baseTitle} 卖点标题 / 价格标签 / 行动召唤`,
      headingFamily: 'Montserrat',
      bodyFamily: 'Noto Sans SC',
      headingFallback: 'Montserrat, Inter, Arial, sans-serif',
      bodyFallback: 'Noto Sans SC, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif',
      rationale: '标题字面更硬朗利落，正文使用稳定中文黑体体系，适合高信息密度和快速扫读。',
      badge: 'Conversion',
      headingSize: '42px',
      headingWeight: 800,
      headingTracking: '-0.02em',
      headingLeading: '1',
      kickerSize: '14px',
      kickerWeight: 700,
      bodySize: '14px',
      bodyWeight: 500,
      bodyLeading: '1.75',
      bodyMaxWidth: '24rem',
      layoutMode: 'conversion',
    });
  }

  if (premium || directions.length < 3) {
    directions.push({
      label: '高级质感型',
      tone: '适合轻奢、礼盒、材质感较强的版面',
      useCase: `${baseTitle} 副标题 / 材质说明 / 气质化文案`,
      headingFamily: 'Cormorant Garamond',
      bodyFamily: 'Noto Serif SC',
      headingFallback: 'Cormorant Garamond, Times New Roman, serif',
      bodyFallback: 'Noto Serif SC, Source Han Serif SC, Songti SC, serif',
      rationale: '标题用高对比衬线建立精致感，正文改为更稳定的中文宋系，适合强调礼盒与材质光影。',
      badge: 'Premium',
      headingSize: '38px',
      headingWeight: 600,
      headingTracking: '0.02em',
      headingLeading: '1.12',
      kickerSize: '14px',
      kickerWeight: 500,
      bodySize: '15px',
      bodyWeight: 400,
      bodyLeading: '1.95',
      bodyMaxWidth: '26rem',
      layoutMode: 'premium',
    });
  }

  const fallbackOption = brief.typography.options?.[0];
  if (directions.length < 3 && fallbackOption) {
    directions.push({
      label: fallbackOption.name || '当前推荐型',
      tone: '沿用 AI 当前输出的基础配对',
      useCase: `${baseTitle} 标题 / 正文基础组合`,
      headingFamily: fallbackOption.heading?.family || brief.typography.heading?.family || 'system-ui',
      bodyFamily: fallbackOption.body?.family || brief.typography.body?.family || 'system-ui',
      headingFallback: `${fallbackOption.heading?.family || brief.typography.heading?.family || 'system-ui'}, PingFang SC, sans-serif`,
      bodyFallback: `${fallbackOption.body?.family || brief.typography.body?.family || 'system-ui'}, PingFang SC, sans-serif`,
      rationale: fallbackOption.why || '保留当前 AI 输出，作为更稳妥的基础方案。',
      badge: 'Baseline',
      headingSize: '36px',
      headingWeight: 700,
      headingTracking: '0em',
      headingLeading: '1.1',
      kickerSize: '14px',
      kickerWeight: 600,
      bodySize: '14px',
      bodyWeight: 400,
      bodyLeading: '1.85',
      bodyMaxWidth: '25rem',
      layoutMode: 'conversion',
    });
  }

  return directions.slice(0, 3);
}

export default function Home() {
  const [scrollY, setScrollY] = useState(0);
  const [visibleCards, setVisibleCards] = useState<Set<string>>(new Set());

  const [meta, setMeta] = useState<Meta | null>(null);
  const [skipped, setSkipped] = useState<SkippedRow[]>([]);
  const [resultsRaw, setResultsRaw] = useState<ResultRow[]>([]);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [strategyVisuals, setStrategyVisuals] = useState<StrategyVisuals | null>(null);
  const [strategyVisualsSource, setStrategyVisualsSource] = useState<'run' | null>(null);
  const [historyRuns, setHistoryRuns] = useState<RunListItem[]>([]);
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'ready' | 'fallback'>('all');
  const [activePaletteTab, setActivePaletteTab] = useState<string>('user-intent');
  const [generatedTypeImages, setGeneratedTypeImages] = useState<GeneratedTypeImage[]>([]);
  const [isGeneratingTypeImages, setIsGeneratingTypeImages] = useState(false);
  const [typographyArtMeta, setTypographyArtMeta] = useState<TypographyArtPayload | null>(null);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string>('');
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [lightboxScale, setLightboxScale] = useState(1);
  const [lightboxOffset, setLightboxOffset] = useState({ x: 0, y: 0 });
  const [lightboxDragging, setLightboxDragging] = useState(false);
  const dragStateRef = useRef({ startX: 0, startY: 0, originX: 0, originY: 0 });

  const runIdFromUrl = useMemo(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get("run");
  }, []);

  useEffect(() => {
    const load = async () => {
      let runId = runIdFromUrl;
      if (!runId) {
        try {
          const latest = (await fetch("/design-plan/latest.json").then(r => r.json())) as Latest;
          runId = latest?.runId;
        } catch {
          // ignore
        }
      }
      if (!runId) return;

      const base = `/history/${encodeURIComponent(runId)}`;
      const readJsonIfValid = async (url: string) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return null;
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) return null;
          return await res.json();
        } catch {
          return null;
        }
      };

      const [m, r, s, b, runSv, runTypographyArt, runsManifest] = await Promise.all([
        fetch(`${base}/meta.json`).then(res => res.json()).catch(() => null),
        fetch(`${base}/results.json`).then(res => res.json()).catch(() => []),
        fetch(`${base}/skipped.json`).then(res => res.json()).catch(() => []),
        fetch(`${base}/brief.json`).then(res => res.json()).catch(() => null),
        readJsonIfValid(`${base}/strategy-visuals.json`),
        readJsonIfValid(`${base}/typography-art.json`),
        readJsonIfValid('/design-plan/runs.json'),
      ]);
      const fallbackSv = runSv ? null : await readJsonIfValid('/design-plan/strategy-visuals.json');
      const sv = runSv || fallbackSv;
      setHistoryRuns(Array.isArray((runsManifest as any)?.runs) ? (runsManifest as any).runs : []);
      setMeta(m);
      setResultsRaw(Array.isArray(r) ? r : []);
      setSkipped(Array.isArray(s) ? s : []);
      setBrief(b);
      setStrategyVisuals(sv);
      setStrategyVisualsSource(runSv ? 'run' : null);
      if (runTypographyArt) {
        setTypographyArtMeta(runTypographyArt as any);
        const preloaded = Array.isArray((runTypographyArt as any)?.models)
          ? (runTypographyArt as any).models.map((item: any) => ({ model: item.model, label: item.label, url: item.url, error: item.error }))
          : [];
        if (preloaded.length) setGeneratedTypeImages(preloaded);
      }
      if (b?.selectedPaletteId) setActivePaletteTab(b.selectedPaletteId);

      // Load online font stylesheets when available, but do not limit typography rendering to Google-only logic.
      const fontUrls: string[] = [
        'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&family=Noto+Serif+SC:wght@400;600;700;900&family=Montserrat:wght@500;700;800&family=Cormorant+Garamond:wght@500;600;700&family=Playfair+Display:wght@600;700;800&family=DM+Serif+Display:ital@0;1&family=Bodoni+Moda:opsz,wght@6..96,600;6..96,700&family=Cinzel:wght@500;600;700&family=Great+Vibes&family=Parisienne&display=swap',
      ];
      if (b?.typography?.googleFontsUrl) fontUrls.push(b.typography.googleFontsUrl);
      if (Array.isArray(b?.typography?.options)) {
        for (const opt of b.typography.options) {
          if (opt?.googleFontsUrl) fontUrls.push(opt.googleFontsUrl);
        }
      }

      for (const href of Array.from(new Set(fontUrls)).slice(0, 6)) {
        if (!href) continue;
        const exists = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some((l) => (l as HTMLLinkElement).href === href);
        if (exists) continue;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
      }
    };
    load();
  }, [runIdFromUrl]);

  const results: ResultCard[] = useMemo(() => {
    return (resultsRaw || []).map((it, idx) => ({
      id: `${it.site}-${idx}`,
      site: it.site,
      title: it.name,
      pageUrl: it.page_url,
      imageUrl: it.image_url,
    }));
  }, [resultsRaw]);

  const currentRunIndex = useMemo(() => {
    const current = meta?.runId || runIdFromUrl;
    if (!current) return -1;
    return historyRuns.findIndex((run) => run.runId === current);
  }, [historyRuns, meta?.runId, runIdFromUrl]);

  const currentRunNav = useMemo(() => {
    if (currentRunIndex < 0) {
      return { previous: null as RunListItem | null, next: null as RunListItem | null, latest: historyRuns[0] || null };
    }
    return {
      previous: historyRuns[currentRunIndex - 1] || null,
      next: historyRuns[currentRunIndex + 1] || null,
      latest: historyRuns[0] || null,
    };
  }, [historyRuns, currentRunIndex]);

  const siteCounts = useMemo(() => {
    const siteIds = ((meta as any)?.sites || ["huaban", "google_images", "pinterest", "zcool"]) as string[];
    const labels: Record<string, string> = {
      huaban: "花瓣网 (Huaban)",
      google_images: "Google Images",
      pinterest: "Pinterest",
      zcool: "站酷 (ZCOOL)",
    };

    const normalized = new Map<string, string>();
    for (const siteId of siteIds) normalized.set(labels[siteId] || siteId, siteId);

    const m = new Map<string, number>();
    for (const r of results) {
      const label = String(r.site);
      m.set(label, (m.get(label) || 0) + 1);
    }

    for (const siteId of siteIds) {
      const label = labels[siteId] || siteId;
      m.set(label, Math.max(m.get(label) || 0, 3));
    }

    return Array.from(m.entries())
      .filter(([label]) => normalized.has(label) || m.get(label))
      .sort((a, b) => a[0].localeCompare(b[0], 'zh-CN'));
  }, [results, meta]);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisibleCards((prev) => {
              const next = new Set(prev);
              next.add(entry.target.id);
              return next;
            });
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('[data-observe]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!lightboxOpen) {
      setLightboxScale(1);
      setLightboxOffset({ x: 0, y: 0 });
      setLightboxDragging(false);
    }
  }, [lightboxOpen]);

  const zoomLightbox = (delta: number) => {
    setLightboxScale((prev) => {
      const next = Math.min(4, Math.max(0.75, Number((prev + delta).toFixed(2))));
      if (next <= 1) setLightboxOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const resetLightboxView = () => {
    setLightboxScale(1);
    setLightboxOffset({ x: 0, y: 0 });
    setLightboxDragging(false);
  };

  const startLightboxDrag = (clientX: number, clientY: number) => {
    if (lightboxScale <= 1) return;
    dragStateRef.current = {
      startX: clientX,
      startY: clientY,
      originX: lightboxOffset.x,
      originY: lightboxOffset.y,
    };
    setLightboxDragging(true);
  };

  const updateLightboxDrag = (clientX: number, clientY: number) => {
    if (!lightboxDragging) return;
    const dx = clientX - dragStateRef.current.startX;
    const dy = clientY - dragStateRef.current.startY;
    setLightboxOffset({
      x: dragStateRef.current.originX + dx,
      y: dragStateRef.current.originY + dy,
    });
  };

  const stopLightboxDrag = () => {
    setLightboxDragging(false);
  };

  const handleGenerateTypographyArt = async () => {
    if (!brief && !meta) return;
    setIsGeneratingTypeImages(true);
    setGeneratedTypeImages([]);
    try {
      const title = brief?.title || meta?.query || '节日海报';
      const query = meta?.query || brief?.title || '电商海报';
      const paletteIntent = brief?.palette?.designIntent || '';
      const typoHint = brief?.typography?.pairing || '';
      const prompt = `请基于用户需求“${query}”生成一张艺术化标题字型参考图。主标题文字为“${title}”。仅聚焦字体设计本身，不要生成完整海报，不要复杂场景，不要商品主体，不要人物，不要包装，不要装饰插画，不要额外文案。画面必须以单个主标题字型为唯一主体，居中构图，必须为纯白色背景（#FFFFFF），禁止渐变背景、纹理背景、场景背景、装饰背景，强调中文字体设计、花体、书写感、装饰性 display、高级感、节庆浪漫氛围，适合品牌海报 KV 与电商活动头图。输出应更像字体提案 / 标题字设计稿，而不是海报成品。补充语义：${paletteIntent} ${typoHint}`;

      const response = await fetch('/api/typography-art', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(String(data?.error || '生成失败'));
      }

      const next: GeneratedTypeImage[] = [];
      if (data?.gemini?.url) next.push({ model: 'gemini', label: 'Gemini', url: data.gemini.url });
      else next.push({ model: 'gemini', label: 'Gemini', error: String(data?.gemini?.error || '生成失败') });

      if (data?.doubao?.url) next.push({ model: 'doubao', label: 'Doubao', url: data.doubao.url });
      else next.push({ model: 'doubao', label: 'Doubao', error: String(data?.doubao?.error || '生成失败') });

      setGeneratedTypeImages(next);
      setTypographyArtMeta({ prompt, generatedAt: new Date().toISOString(), title, query, models: next.map((item) => ({ model: item.model, label: item.label, url: item.url || '', error: item.error || null })) });
    } catch (error: any) {
      setGeneratedTypeImages([
        { model: 'gemini', label: 'Gemini', error: String(error?.message || error || '生成失败') },
        { model: 'doubao', label: 'Doubao', error: String(error?.message || error || '生成失败') },
      ]);
    } finally {
      setIsGeneratingTypeImages(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 overflow-hidden">
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="fixed inset-0 h-screen w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-0 bg-[#050505] p-0 text-white shadow-none data-[state=open]:zoom-in-100 data-[state=closed]:zoom-out-100">
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 bg-gradient-to-b from-black/70 via-black/35 to-transparent px-6 py-4">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{lightboxTitle || '截图预览'}</div>
              <div className="mt-1 text-xs text-white/55">支持缩放、拖拽移动、双击重置</div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => zoomLightbox(-0.25)} className="rounded-lg border border-white/12 bg-black/35 px-3 py-2 text-sm hover:bg-white/12">-</button>
              <div className="min-w-[64px] text-center text-xs text-white/70">{Math.round(lightboxScale * 100)}%</div>
              <button type="button" onClick={() => zoomLightbox(0.25)} className="rounded-lg border border-white/12 bg-black/35 px-3 py-2 text-sm hover:bg-white/12">+</button>
              <button type="button" onClick={resetLightboxView} className="rounded-lg border border-white/12 bg-black/35 px-3 py-2 text-sm hover:bg-white/12">重置</button>
            </div>
          </div>

          <div
            className="relative h-screen w-screen overflow-hidden bg-[#050505]"
            onMouseMove={(e) => updateLightboxDrag(e.clientX, e.clientY)}
            onMouseUp={stopLightboxDrag}
            onMouseLeave={stopLightboxDrag}
            onTouchMove={(e) => {
              const touch = e.touches[0];
              if (touch) updateLightboxDrag(touch.clientX, touch.clientY);
            }}
            onTouchEnd={stopLightboxDrag}
          >
            {lightboxSrc ? (
              <img
                src={lightboxSrc}
                alt={lightboxTitle}
                className="absolute left-1/2 top-1/2 max-w-none select-none"
                style={{
                  transform: `translate(calc(-50% + ${lightboxOffset.x}px), calc(-50% + ${lightboxOffset.y}px)) scale(${lightboxScale})`,
                  maxHeight: 'none',
                  width: 'auto',
                  height: 'auto',
                  cursor: lightboxScale > 1 ? (lightboxDragging ? 'grabbing' : 'grab') : 'default',
                }}
                draggable={false}
                onDoubleClick={resetLightboxView}
                onMouseDown={(e) => startLightboxDrag(e.clientX, e.clientY)}
                onTouchStart={(e) => {
                  const touch = e.touches[0];
                  if (touch) startLightboxDrag(touch.clientX, touch.clientY);
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  zoomLightbox(e.deltaY > 0 ? -0.2 : 0.2);
                }}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-sm bg-white/80 border-b border-slate-100">
        <div className="container py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-slate-900">2026 Design Trends</h1>
          <div className="flex gap-6 text-sm font-medium text-slate-600">
            <a href="#strategy-panel" className="hover:text-slate-900 transition">Strategy</a>
            <a href="#trends" className="hover:text-slate-900 transition">Trends</a>
            <a href="#palette" className="hover:text-slate-900 transition">Colors</a>
            <a href="#keywords" className="hover:text-slate-900 transition">Keywords</a>
          </div>
        </div>
      </nav>

      {/* Strategy Panel (moved to top) */}
      {brief?.strategy ? (
        <section id="strategy-panel" className="pt-32 pb-16 relative">
          <div className="container">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="md:col-span-2 pb-2">
                <div className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Strategy First</div>
                <h2 className="mt-3 text-4xl md:text-6xl font-bold text-slate-900">策略面板</h2>
                {brief?.title || meta?.query ? (
                  <div className="mt-3 text-lg md:text-2xl font-medium text-slate-600">{brief?.title || meta?.query}</div>
                ) : null}
                <p className="mt-4 text-lg text-slate-600 max-w-4xl">
                  {brief?.philosophy || '优先展示本次策略拆解，让页面先回答“为什么这样做”，再往下看具体图形、材质、动效和结果。'}
                </p>
                {meta?.runId ? (
                  <div className="mt-3 text-sm text-slate-400 font-mono">run: {meta.runId}</div>
                ) : null}
              </div>

              {[
                ["核心心智", brief.strategy.coreMindset],
                ["视觉色调", brief.strategy.visualTone],
                ["图形形态语言", brief.strategy.shapeLanguage],
                ["质感材质光影", brief.strategy.materialLight],
                ["动效交互动态", Array.isArray(strategyVisuals?.motion?.generated) && strategyVisuals.motion.generated.length > 0 ? strategyVisuals.motion.generated.map((item: any) => `${item?.name}：${item?.purpose || item?.scene || ''}`).join("；") : (Array.isArray(brief.strategy.motion) ? brief.strategy.motion.join("；") : "")],
                ["文案语感调性", brief.strategy.copyTone],
                ["字体字型排版", brief.strategy.typographyLayout],
                ["策略解读与场景侧重", brief.strategy.scenarioFocus],
              ].map(([title, body]) => (
                <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">{title}</div>
                  <div className="mt-2 text-slate-600 text-sm leading-relaxed whitespace-pre-wrap">{body as any}</div>
                </div>
              ))}
            </div>

            {Array.isArray(brief.strategy.enKeywords) && brief.strategy.enKeywords.length ? (
              <div className="mt-8 flex flex-wrap gap-2">
                {brief.strategy.enKeywords.map((k: string) => (
                  <span key={k} className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm">
                    {k}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="w-full h-16 bg-gradient-to-b from-transparent via-slate-50/60 to-transparent" />

      {/* Results Section (from design-plan) */}
      <section id="trends" className="py-20 relative">
        <div className="container">
          <div className="mb-10">
            <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              Design Plan Moodboard
            </h3>
            <p className="text-lg text-slate-600 max-w-3xl">
              {brief?.title ? (
                <>
                  Theme: <span className="font-semibold text-slate-800">{brief.title}</span>
                </>
              ) : meta?.query ? (
                <>
                  Query: <span className="font-semibold text-slate-800">{meta.query}</span>
                </>
              ) : (
                <>Rendered from the <strong>design-plan</strong> skill output.</>
              )}
              {meta?.createdAt ? (
                <span className="ml-2 text-slate-400">({new Date(meta.createdAt).toLocaleString()})</span>
              ) : null}
              {meta?.runId ? (
                <span className="block mt-2 text-sm text-slate-400 font-mono">run: {meta.runId}</span>
              ) : null}
              {brief?.philosophy ? (
                <span className="block mt-3 text-slate-600">{brief.philosophy}</span>
              ) : null}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {siteCounts.map(([site, count]) => (
                <span key={site} className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm font-medium">
                  {site}: {count}
                </span>
              ))}
            </div>

            {historyRuns.length > 0 ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Run Navigation</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {currentRunNav.latest ? (
                    <a href={`/?run=${encodeURIComponent(currentRunNav.latest.runId)}`} className="rounded-full bg-white px-3 py-2 text-sm text-slate-700 border border-slate-200 hover:border-slate-300">
                      最新 run
                    </a>
                  ) : null}
                  {currentRunNav.previous ? (
                    <a href={`/?run=${encodeURIComponent(currentRunNav.previous.runId)}`} className="rounded-full bg-white px-3 py-2 text-sm text-slate-700 border border-slate-200 hover:border-slate-300">
                      上一条
                    </a>
                  ) : null}
                  {currentRunNav.next ? (
                    <a href={`/?run=${encodeURIComponent(currentRunNav.next.runId)}`} className="rounded-full bg-white px-3 py-2 text-sm text-slate-700 border border-slate-200 hover:border-slate-300">
                      下一条
                    </a>
                  ) : null}
                  <a href="/history" className="rounded-full bg-white px-3 py-2 text-sm text-slate-700 border border-slate-200 hover:border-slate-300">
                    打开历史索引
                  </a>
                </div>
              </div>
            ) : null}
          </div>

          {results.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">
              <div className="font-semibold text-slate-900">No results parsed</div>
              <div className="mt-2 text-sm">
                Current run: <code className="font-mono">{runIdFromUrl || meta?.runId || "(latest)"}</code>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4">
                {(() => {
                  const runId = runIdFromUrl || meta?.runId;
                  if (!runId) return null;
                  const siteIds = (meta as any)?.sites || ["huaban", "google_images", "pinterest"];
                  const skippedBySite = new Map<string, string>();
                  for (const row of skipped) skippedBySite.set(String(row.site), String(row.reason));

                  return (siteIds as string[]).map((siteId) => {
                    const imgUrl = `/history/${encodeURIComponent(runId)}/screenshots/${siteId}.search-1.png`;
                    const reason = skippedBySite.get(siteId) || skippedBySite.get(siteId === 'google_images' ? 'Google Images' : siteId) || "";
                    const searchUrl = skipped.find(x => String(x.site).toLowerCase().includes(siteId.replace('_',' ')))?.search_url || skipped.find(x => String(x.site).toLowerCase().includes('google') && siteId==='google_images')?.search_url || '';

                    const shots = [1, 2, 3].map((i) => {
                      const u = `/history/${encodeURIComponent(runId)}/screenshots/${siteId}.search-${i}.png`;
                      return { idx: i, url: u };
                    });

                    return (
                      <div key={siteId} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                        <div className="p-4 border-b border-slate-200">
                          <div className="text-sm font-semibold text-slate-900">{siteId}</div>
                          {reason ? <div className="mt-1 text-xs text-slate-600">{reason}</div> : null}
                          {searchUrl ? (
                            <a href={searchUrl} target="_blank" rel="noreferrer" className="mt-2 block text-xs text-slate-600 underline break-all">
                              {searchUrl}
                            </a>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-3 gap-2 p-4">
                          {shots.map((shot) => (
                            <div key={shot.idx} className="aspect-video bg-slate-50 relative overflow-hidden rounded-lg border border-slate-200">
                              <img
                                src={shot.url}
                                alt={`${siteId} search-${shot.idx}`}
                                className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
                                loading="lazy"
                                onClick={() => {
                                  setLightboxSrc(shot.url);
                                  setLightboxTitle(`${siteId} search-${shot.idx}`);
                                  setLightboxOpen(true);
                                }}
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="text-sm text-slate-600">
                Showing screenshots by site (3 screens each). Results list is still loaded but screenshots are the primary moodboard.
              </div>

              <div className="mt-4 grid grid-cols-1 gap-6">
                {(() => {
                  const runId = runIdFromUrl || meta?.runId;
                  if (!runId) return null;

                  const siteIds = (meta as any)?.sites || ["huaban", "google_images", "pinterest", "zcool"];
                  const skippedBySite = new Map<string, string>();
                  for (const row of skipped) skippedBySite.set(String(row.site), String(row.reason));

                  return (siteIds as string[]).map((siteId) => {
                    const reason = skippedBySite.get(siteId) || skippedBySite.get(siteId === 'google_images' ? 'Google Images' : siteId) || "";

                    // Prefer linking to the searchUrl we attempted (skipped), else fallback to the results entry page_url.
                    const searchUrl =
                      skipped.find(x => String(x.site).toLowerCase().includes(siteId.replace('_',' ')))?.search_url ||
                      skipped.find(x => String(x.site).toLowerCase().includes('google') && siteId==='google_images')?.search_url ||
                      results.find(r => String(r.site).toLowerCase().includes(siteId.replace('_',' ')))?.pageUrl ||
                      '';

                    const shots = [1, 2, 3].map((i) => ({
                      idx: i,
                      url: `/history/${encodeURIComponent(runId)}/screenshots/${siteId}.search-${i}.png`,
                    }));

                    // Fallback images: if screenshots are missing (older runs), use the first few image_url from results.json.
                    const fallbackImages = results
                      .filter(r => String(r.site).toLowerCase().includes(siteId.replace('_',' ')))
                      .map(r => r.imageUrl)
                      .filter(Boolean)
                      .slice(0, 6);

                    return (
                      <div key={siteId} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                        <div className="p-4 border-b border-slate-200">
                          <div className="text-sm font-semibold text-slate-900">{siteId}</div>
                          {reason ? <div className="mt-1 text-xs text-slate-600">{reason}</div> : null}
                          {searchUrl ? (
                            <a href={searchUrl} target="_blank" rel="noreferrer" className="mt-2 block text-xs text-slate-600 underline break-all">
                              {searchUrl}
                            </a>
                          ) : null}
                        </div>

                        <div className="px-4 pb-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 py-2">
                            {shots.map((shot) => (
                              <div
                                key={`shot-${shot.idx}`}
                                className="aspect-video bg-slate-50 relative overflow-hidden rounded-xl border border-slate-200"
                              >
                                <img
                                  src={shot.url}
                                  alt={`${siteId} search-${shot.idx}`}
                                  className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
                                  loading="lazy"
                                  onClick={() => {
                                    setLightboxSrc(shot.url);
                                    setLightboxTitle(`${siteId} search-${shot.idx}`);
                                    setLightboxOpen(true);
                                  }}
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                              </div>
                            ))}

                            {fallbackImages.length
                              ? fallbackImages.map((u, i) => (
                                  <div
                                    key={`fb-${i}`}
                                    className="aspect-video bg-slate-50 relative overflow-hidden rounded-xl border border-slate-200"
                                  >
                                    <img
                                      src={u}
                                      alt={`${siteId} fallback-${i + 1}`}
                                      referrerPolicy="no-referrer"
                                      className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
                                      loading="lazy"
                                      onClick={() => {
                                        setLightboxSrc(u);
                                        setLightboxTitle(`${siteId} fallback-${i + 1}`);
                                        setLightboxOpen(true);
                                      }}
                                      onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                                      }}
                                    />
                                  </div>
                                ))
                              : null}
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Organic Divider */}
      <div className="w-full h-20 bg-gradient-to-b from-transparent via-emerald-50/30 to-transparent" />

      {/* Strategy Visual Modules */}
      {brief?.strategy && strategyVisualsSource === 'run' && strategyVisuals ? (
        <section className="py-20 relative">
          <div className="container">
            <div className="mb-16 flex items-end justify-between gap-6 flex-wrap">
              <div>
                <div className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Strategy Visual Modules</div>
                <h3 className="mt-3 text-4xl md:text-5xl font-bold text-slate-900">
                  图形 / 材质 / 动效
                </h3>
                <p className="mt-4 text-lg text-slate-600 max-w-3xl">
                  参照当前 Color Palette 的独立板块逻辑，将“图形形态语言、质感材质光影、动效交互动态”前置为并列视觉模块。
                </p>
              </div>
              {strategyVisuals?.referenceLayout?.title ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600">
                  <div className="font-semibold text-slate-900">Reference</div>
                  <div className="mt-1">{strategyVisuals.referenceLayout.title}</div>
                </div>
              ) : null}
            </div>

            <div className="space-y-12">
              {[
                {
                  id: 'shape',
                  title: '图形形态语言',
                  body: brief.strategy.shapeLanguage,
                  sources: (strategyVisuals?.shapeLanguage?.webList?.length
                    ? strategyVisuals.shapeLanguage.webList
                    : [
                        {
                          source: strategyVisuals?.shapeLanguage?.source,
                          query: strategyVisuals?.shapeLanguage?.query,
                          note: strategyVisuals?.shapeLanguage?.note,
                          shots: strategyVisuals?.shapeLanguage?.shots || [],
                          screenIndexes: strategyVisuals?.shapeLanguage?.screenIndexes || [1, 3, 5],
                        },
                        {
                          source: strategyVisuals?.shapeLanguage?.dribbble?.source,
                          query: strategyVisuals?.shapeLanguage?.dribbble?.query,
                          note: strategyVisuals?.shapeLanguage?.dribbble?.note,
                          shots: strategyVisuals?.shapeLanguage?.dribbble?.shots || [],
                          screenIndexes: strategyVisuals?.shapeLanguage?.dribbble?.screenIndexes || [1, 3, 5],
                        },
                      ]).filter((site) => site?.source),
                },
                {
                  id: 'material',
                  title: '质感材质光影',
                  body: brief.strategy.materialLight,
                  sources: (strategyVisuals?.materialLight?.webList?.length
                    ? strategyVisuals.materialLight.webList
                    : [
                        {
                          source: strategyVisuals?.materialLight?.source,
                          query: strategyVisuals?.materialLight?.query,
                          note: strategyVisuals?.materialLight?.note,
                          shots: strategyVisuals?.materialLight?.shots || [],
                          screenIndexes: strategyVisuals?.materialLight?.screenIndexes || [1, 3, 5],
                        },
                        {
                          source: strategyVisuals?.materialLight?.dribbble?.source,
                          query: strategyVisuals?.materialLight?.dribbble?.query,
                          note: strategyVisuals?.materialLight?.dribbble?.note,
                          shots: strategyVisuals?.materialLight?.dribbble?.shots || [],
                          screenIndexes: strategyVisuals?.materialLight?.dribbble?.screenIndexes || [1, 3, 5],
                        },
                      ]).filter((site) => site?.source),
                },
              ].map((section) => {
                const preferredSource = section.sources.find((site) => site?.status === 'ok' && site?.source) || section.sources.find((site) => site?.source);
                return (
                <div key={section.id} className="rounded-[32px] border border-slate-200 bg-white p-8 md:p-10 shadow-sm">
                  <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{section.title}</div>
                  <div className="mt-4 text-base leading-8 text-slate-700 whitespace-pre-wrap">{section.body}</div>
                  {preferredSource?.query ? (
                    <div className="mt-6 rounded-2xl bg-slate-50 p-4 border border-slate-200">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Search Query</div>
                      <div className="mt-2 text-sm text-slate-700">{preferredSource.query}</div>
                      {preferredSource?.source ? <div className="mt-2 text-xs text-slate-500">Representative Source: {preferredSource.source}</div> : null}
                    </div>
                  ) : null}

                  <div className="mt-8 space-y-6">
                    {section.sources.filter((site) => site?.source).map((site) => (
                      <div key={`${section.id}-${site.source}`} className="overflow-hidden rounded-[28px] border border-slate-200 bg-slate-50/55">
                        <div className="border-b border-slate-200 bg-white px-6 py-5">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="min-w-0">
                              <div className="text-2xl font-bold tracking-tight text-slate-900">{site.source}</div>
                              {site.pageUrl ? (
                                <div className="mt-3 break-all text-sm text-slate-500">
                                  <a href={site.pageUrl} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2">
                                    {site.pageUrl}
                                  </a>
                                </div>
                              ) : null}
                            </div>
                            <div className="text-xs text-slate-500 text-right">
                              {site.query ? <div>Query: {site.query}</div> : null}
                              <div className="mt-1">截取屏序：{(site.screenIndexes || [1, 3, 5]).join(' / ') || '—'}</div>
                              {site.status && site.status !== 'ok' ? <div className="mt-1 text-amber-600">{site.status}{site.reason ? ` · ${site.reason}` : ''}</div> : null}
                            </div>
                          </div>
                        </div>

                        <div className="px-6 py-5">
                          {site.shots?.length && site.status !== 'skipped' ? (
                            <div className="grid gap-4 xl:grid-cols-3">
                              {site.shots.map((src, idx) => (
                                <button
                                  key={src}
                                  type="button"
                                  className="group text-left"
                                  onClick={() => {
                                    setLightboxSrc(src);
                                    setLightboxTitle(`${section.title} · ${site.source} · 第${(site.screenIndexes || [1,3,5])[idx] || idx + 1}屏`);
                                    setLightboxOpen(true);
                                  }}
                                >
                                  <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                    <img src={src} alt={`${section.title}-${site.source}-${idx + 1}`} className="w-full h-full object-contain bg-white transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-5 text-sm text-slate-500">
                              {site.status === 'skipped' ? '该来源本次被验证 / 验证码 / 登录流程拦截，保留检索页链接但不作为有效参考截图。' : '该来源本次未抓到可展示截图。'}
                            </div>
                          )}

                          {site.note ? (
                            <div className="mt-4 text-xs text-slate-500">{site.note}</div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {(Array.isArray(strategyVisuals?.motion?.generated) && strategyVisuals.motion.generated.length > 0) || brief?.strategy?.motion?.length ? (
        <section id="motion-strategy" className="py-20 relative">
          <div className="container">
            <div className="mb-10">
              <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Motion Strategy</h3>
              <p className="text-lg text-slate-600 max-w-4xl">
                基于本次 brief 的真实诉求推导动效方向，并将 3 个场景编译为可在页面中直接播放的网页动效预览。
              </p>
            </div>
            {(() => {
              const motionScenes = (strategyVisuals?.motion?.compiled?.scenes?.length
                ? strategyVisuals.motion.compiled.scenes
                : (strategyVisuals?.motion?.generated || [])) as Array<any>;
              const motionTheme = inferMotionTheme(brief, meta, strategyVisuals);
              return (
                <div className="space-y-8">
                  <div className="grid gap-6 xl:grid-cols-2">
                    <div className="rounded-[32px] border border-slate-200 bg-white p-6 md:p-7 shadow-sm">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">用户诉求</div>
                      <div className="mt-4 text-base leading-8 text-slate-700">
                        {strategyVisuals?.motion?.intent?.userDemand || '未提取到明确诉求'}
                      </div>
                      {!!strategyVisuals?.motion?.intent?.expressionGoals?.length && (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {strategyVisuals.motion.intent.expressionGoals.map((goal) => (
                            <span key={goal} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
                              {goal}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-[32px] border border-slate-200 bg-white p-6 md:p-7 shadow-sm">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">动效方案</div>
                      <div className="mt-4 text-base leading-8 text-slate-700">
                        {strategyVisuals?.motion?.solution?.recommendedApproach || '未生成推荐方案。'}
                      </div>
                      {!!strategyVisuals?.motion?.solution?.principles?.length && (
                        <div className="mt-5 space-y-2">
                          {strategyVisuals.motion.solution.principles.map((item) => (
                            <div key={item} className="text-sm leading-7 text-slate-600">• {item}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-slate-200 bg-white px-5 py-4 shadow-sm">
                    <div className="text-sm text-slate-600">
                      {motionScenes.length
                        ? `已真实编译 ${motionScenes.length} 个网页动效场景，可直接在当前页面播放。`
                        : '当前还没有可播放的编译场景。'}
                    </div>
                    <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                      {strategyVisuals?.motion?.compiled?.engine || 'design-plan-css-motion-v1'}
                    </div>
                  </div>

                  <div className="grid gap-5 xl:grid-cols-3">
                    {motionScenes.map((item: any, idx: number) => {
                        const themePresets: Record<MotionTheme, { gradients: string[]; cardBg: string; subText: string }> = {
                          midautumn: {
                            gradients: [
                              'from-[#4B2A10] via-[#24150D] to-[#120C0A]',
                              'from-[#5A3110] via-[#2A170D] to-[#140D0A]',
                              'from-[#3F2A17] via-[#20140D] to-[#120D0A]',
                            ],
                            cardBg: 'bg-[#2B160F] text-white',
                            subText: 'text-white/70',
                          },
                          valentine: {
                            gradients: [
                              'from-[#6D163D] via-[#361222] to-[#180C16]',
                              'from-[#7B1F4C] via-[#43152A] to-[#1C0C16]',
                              'from-[#5A173B] via-[#32121F] to-[#160B12]',
                            ],
                            cardBg: 'bg-[#34131F] text-white',
                            subText: 'text-white/72',
                          },
                          yeargoods: {
                            gradients: [
                              'from-[#8C2A16] via-[#551A10] to-[#2A0F0D]',
                              'from-[#A5331A] via-[#5F1F12] to-[#2F120D]',
                              'from-[#7F2414] via-[#4D180F] to-[#260F0C]',
                            ],
                            cardBg: 'bg-[#4A170F] text-white',
                            subText: 'text-white/70',
                          },
                          midyearsale: {
                            gradients: [
                              'from-[#7A1E0E] via-[#BF240D] to-[#FF6A3D]',
                              'from-[#8E220D] via-[#D73B14] to-[#FF8757]',
                              'from-[#6F150D] via-[#AA220F] to-[#FF6A3D]',
                            ],
                            cardBg: 'bg-[#54160F] text-white',
                            subText: 'text-white/72',
                          },
                          generic: {
                            gradients: [
                              'from-[#334155] via-[#1E293B] to-[#0F172A]',
                              'from-[#374151] via-[#1F2937] to-[#111827]',
                              'from-[#475569] via-[#334155] to-[#1E293B]',
                            ],
                            cardBg: 'bg-[#1E293B] text-white',
                            subText: 'text-white/70',
                          },
                        };
                        const preset = themePresets[motionTheme];
                        const gradients = preset.gradients;
                        const cardBg = preset.cardBg;
                        const subText = preset.subText;
                        const scene = item?.scene || '动效场景';
                        const config = item?.config || {};
                        const previewLayout = config?.preview?.layout || '';
                        const previewModel = config?.preview?.display || {};
                        const previewSystem = config?.preview?.visualSystem || {};
                        const previewMinHeight = Number(previewSystem?.frameMinHeight || previewModel?.frameMinHeight)
                          || (previewLayout === 'hero-tension'
                            ? 340
                            : previewLayout === 'sequence-flow'
                              ? 340
                              : previewLayout === 'conversion-focus'
                                ? 312
                                : 280);
                        const renderMotionPreview = () => {
                          if (config?.preview?.layout) {
                            const semanticPreview = renderSemanticMotionPreview(item, motionTheme);
                            if (semanticPreview) return semanticPreview;
                          }
                          switch (item?.type) {
                            case 'lantern-swing':
                              return (
                                <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  <div
                                    className="motion-festive-glow absolute left-1/2 top-8 h-24 w-24 -translate-x-1/2 rounded-full blur-3xl"
                                    style={{ backgroundColor: config.glowColor || 'rgba(246,178,74,0.28)' }}
                                  />
                                  <div className="motion-warm-haze absolute inset-x-8 top-8 h-16 rounded-full blur-2xl" />
                                  <div className="absolute top-4 left-1/2 z-20 h-10 w-px -translate-x-1/2 bg-white/35" />
                                  <div className="motion-lantern-wrap absolute left-1/2 top-6 z-20" style={{ ['--swing-deg' as any]: `${config.swingDeg || 7}deg` }}>
                                    <div className="motion-lantern h-[78px] w-[56px] rounded-[22px] border border-white/25 shadow-[0_18px_48px_rgba(0,0,0,0.22)]" style={{ background: `linear-gradient(180deg, ${config.lanternColor || '#D84B2A'} 0%, #9F2814 100%)` }}>
                                      <div className="absolute inset-x-2 top-3 h-[3px] rounded-full bg-white/20" />
                                      <div className="absolute inset-x-2 bottom-3 h-[3px] rounded-full bg-white/20" />
                                      <div className="absolute left-1/2 top-1/2 h-8 w-px -translate-x-1/2 -translate-y-1/2 bg-white/15" />
                                    </div>
                                  </div>
                                  <div className="relative z-30 mt-20 text-center">
                                    <div className="motion-title-float text-[30px] font-bold tracking-[0.06em] text-white drop-shadow-[0_8px_20px_rgba(0,0,0,0.28)]">{config.headline || item?.name}</div>
                                    <div className="mt-2 text-[11px] uppercase tracking-[0.32em] text-white/65">{config.subline || 'Festive entrance'}</div>
                                  </div>
                                </div>
                              );
                            case 'badge-pop':
                              return (
                                <div className="relative z-10 h-full overflow-hidden rounded-2xl p-4">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.16),transparent_58%)]" />
                                  <div className="absolute right-4 top-4 h-16 w-16 rounded-full border border-white/10 bg-white/5 blur-xl" />
                                  <div className="motion-badge-pop absolute left-4 top-4 z-20 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-[0_12px_30px_rgba(198,40,40,0.28)]" style={{ backgroundColor: config.accent || '#C62828' }}>{config.badgeText || '限时满减'}</div>
                                  <div className="absolute inset-x-4 bottom-4 z-10 rounded-2xl border border-white/10 bg-white/10 px-4 py-4 backdrop-blur-md shadow-[0_20px_40px_rgba(0,0,0,0.14)]">
                                    <div className="text-sm text-white/70">爆款年货专区</div>
                                    <div className="motion-price-pop mt-2 text-[34px] font-black tracking-[-0.04em] text-white">{config.priceText || '¥299 起'}</div>
                                    <div className="mt-2 h-px w-full bg-white/10" />
                                    <div className="mt-2 text-[11px] uppercase tracking-[0.24em] text-white/45">Instant promo focus</div>
                                  </div>
                                </div>
                              );
                            case 'gift-open':
                              return (
                                <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  <div className="motion-festive-glow absolute bottom-10 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full blur-3xl bg-[#F6C453]/25" />
                                  <div className="motion-gift-box absolute bottom-6 left-1/2 z-10 h-20 w-24 -translate-x-1/2 rounded-b-[20px] shadow-[0_24px_50px_rgba(0,0,0,0.24)]" style={{ background: `linear-gradient(180deg, ${config.boxColor || '#B71C1C'} 0%, #871515 100%)` }}>
                                    <div className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-[#F6C453]" />
                                  </div>
                                  <div className="motion-gift-lid absolute bottom-[92px] left-1/2 z-20 h-8 w-28 -translate-x-1/2 rounded-xl shadow-[0_18px_32px_rgba(0,0,0,0.18)]" style={{ background: `linear-gradient(180deg, ${config.boxColor || '#B71C1C'} 0%, #9F1818 100%)` }}>
                                    <div className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-[#F6C453]" />
                                  </div>
                                  <div className="motion-gift-product absolute bottom-[118px] left-1/2 z-30 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold text-slate-900 shadow-[0_16px_30px_rgba(246,196,83,0.28)]" style={{ backgroundColor: config.productAccent || '#F6C453' }}>
                                    {config.productLabel || '年礼爆款'}
                                  </div>
                                </div>
                              );
                            case 'moon-halo':
                              if (motionTheme === 'valentine') {
                                return (
                                  <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                    <div className="motion-scene-vignette absolute inset-0" />
                                    <div className="motion-heart-glow absolute left-1/2 top-12 h-24 w-24 -translate-x-1/2 rounded-full blur-3xl bg-[#ff6aa9]/35" />
                                    <div className="motion-heart-core absolute left-1/2 top-14 -translate-x-1/2 text-6xl">💖</div>
                                    <div className="motion-petal motion-petal-a" />
                                    <div className="motion-petal motion-petal-b" />
                                    <div className="motion-petal motion-petal-c" />
                                    <div className="motion-petal motion-petal-d" />
                                    <div className="absolute bottom-6 left-1/2 z-30 w-[72%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                                      <div className="motion-title-float text-xl font-bold tracking-[0.08em] text-white">{config.headline || item?.name}</div>
                                      <div className="mt-1 text-xs text-white/65">heart pulse / petal drift / romantic glow</div>
                                    </div>
                                  </div>
                                );
                              }
                              if (motionTheme === 'yeargoods') {
                                return (
                                  <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                    <div className="motion-scene-vignette absolute inset-0" />
                                    <div className="motion-warm-haze absolute inset-x-8 top-8 h-16 rounded-full blur-2xl" />
                                    <div className="motion-gold-particle motion-gold-particle-1 bg-[#F6C453]" />
                                    <div className="motion-gold-particle motion-gold-particle-2 bg-[#FFD77A]" />
                                    <div className="motion-gold-particle motion-gold-particle-3 bg-[#F6C453]" />
                                    <div className="motion-gold-particle motion-gold-particle-4 bg-[#FFD77A]" />
                                    <div className="motion-gold-particle motion-gold-particle-5 bg-[#F6C453]" />
                                    <div className="absolute top-4 left-1/2 z-20 h-10 w-px -translate-x-1/2 bg-white/35" />
                                    <div className="motion-lantern-wrap absolute left-1/2 top-6 z-20" style={{ ['--swing-deg' as any]: `${config.swingDeg || 7}deg` }}>
                                      <div className="motion-lantern h-[78px] w-[56px] rounded-[22px] border border-white/25 shadow-[0_18px_48px_rgba(0,0,0,0.22)]" style={{ background: `linear-gradient(180deg, ${config.lanternColor || '#D84B2A'} 0%, #9F2814 100%)` }}>
                                        <div className="absolute inset-x-2 top-3 h-[3px] rounded-full bg-white/20" />
                                        <div className="absolute inset-x-2 bottom-3 h-[3px] rounded-full bg-white/20" />
                                      </div>
                                    </div>
                                    <div className="absolute bottom-6 left-1/2 z-30 w-[72%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                                      <div className="motion-title-float text-xl font-bold tracking-[0.08em] text-white">{config.headline || item?.name}</div>
                                      <div className="mt-1 text-xs text-white/65">lantern glow / gold dust / festive atmosphere</div>
                                    </div>
                                  </div>
                                );
                              }
                              return (
                                <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  <div className="motion-cloud motion-cloud-a" />
                                  <div className="motion-cloud motion-cloud-b" />
                                  <div className="motion-osmanthus motion-osmanthus-a" />
                                  <div className="motion-osmanthus motion-osmanthus-b" />
                                  <div className="motion-osmanthus motion-osmanthus-c" />
                                  <div className="absolute inset-x-0 top-6 text-center text-[11px] uppercase tracking-[0.28em] text-white/55">Moon Halo</div>
                                  <div className="motion-moon-core absolute left-1/2 top-12 z-20 h-20 w-20 -translate-x-1/2 rounded-full shadow-[0_0_50px_rgba(246,211,109,0.55)]" style={{ backgroundColor: config.moonColor || '#F6D36D' }} />
                                  <div className="motion-moon-halo absolute left-1/2 top-12 z-10 h-20 w-20 -translate-x-1/2 rounded-full border border-white/45" style={{ ['--halo-scale' as any]: config.haloScale || 1.85 }} />
                                  <div className="motion-moon-halo absolute left-1/2 top-12 z-10 h-20 w-20 -translate-x-1/2 rounded-full border border-white/25" style={{ animationDelay: '1.1s', ['--halo-scale' as any]: config.haloScale || 1.85 }} />
                                  <div className="absolute bottom-6 left-1/2 z-30 w-[72%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                                    <div className="motion-title-float text-xl font-bold tracking-[0.08em] text-white">{config.headline || item?.name}</div>
                                    <div className="mt-1 text-xs text-white/65">moon halo / osmanthus glow / reunion mood</div>
                                  </div>
                                </div>
                              );
                            case 'orb-float':
                              if (motionTheme === 'valentine') {
                                return (
                                  <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                    <div className="motion-scene-vignette absolute inset-0" />
                                    <div className="motion-heart-orbit motion-heart-orbit-a">💗</div>
                                    <div className="motion-heart-orbit motion-heart-orbit-b">💞</div>
                                    <div className="motion-heart-orbit motion-heart-orbit-c">💓</div>
                                    <div className="motion-petal motion-petal-a" />
                                    <div className="motion-petal motion-petal-c" />
                                    <div className="absolute bottom-6 left-1/2 z-20 w-[78%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                                      <div className="text-lg font-semibold text-white">Floating Hearts</div>
                                      <div className="mt-1 text-xs text-white/65">soft romantic movement for gifting mood</div>
                                    </div>
                                  </div>
                                );
                              }
                              if (motionTheme === 'yeargoods') {
                                return (
                                  <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                    <div className="motion-scene-vignette absolute inset-0" />
                                    <div className="motion-gold-particle motion-gold-particle-1 bg-[#F6C453]" />
                                    <div className="motion-gold-particle motion-gold-particle-2 bg-[#FFD77A]" />
                                    <div className="motion-gold-particle motion-gold-particle-3 bg-[#F6C453]" />
                                    <div className="motion-gold-particle motion-gold-particle-4 bg-[#FFD77A]" />
                                    <div className="motion-gold-particle motion-gold-particle-5 bg-[#F6C453]" />
                                    <div className="motion-redpacket motion-redpacket-a">福</div>
                                    <div className="motion-redpacket motion-redpacket-b">礼</div>
                                    <div className="motion-redpacket motion-redpacket-c">券</div>
                                    <div className="absolute bottom-6 left-1/2 z-20 w-[78%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                                      <div className="text-lg font-semibold text-white">Festive Float</div>
                                      <div className="mt-1 text-xs text-white/65">red packets / gold particles / new year rhythm</div>
                                    </div>
                                  </div>
                                );
                              }
                              return (
                                <div className="relative z-10 flex h-full items-center justify-center overflow-hidden rounded-2xl">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  <div className="motion-cloud motion-cloud-c" />
                                  <div className="motion-orb motion-orb-a" style={{ background: 'rgba(255,255,255,0.9)' }} />
                                  <div className="motion-orb motion-orb-b" style={{ background: config.accent || '#CFE6FF' }} />
                                  <div className="motion-orb motion-orb-c" style={{ background: 'rgba(255,236,179,0.9)' }} />
                                  <div className="motion-orb motion-orb-d" style={{ background: 'rgba(246,211,109,0.85)' }} />
                                  <div className="absolute bottom-6 left-1/2 z-20 w-[78%] -translate-x-1/2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-center backdrop-blur-md">
                                    <div className="text-lg font-semibold text-white">Floating Orbs</div>
                                    <div className="mt-1 text-xs text-white/65">soft moonlit movement for reunion mood</div>
                                  </div>
                                </div>
                              );
                            case 'cta-emphasis': {
                              const ctaCopy = motionTheme === 'valentine'
                                ? { badge: config.badgeText || '甜蜜限定', title: '心动礼遇', button: config.ctaText || '送给 TA' }
                                : motionTheme === 'yeargoods'
                                  ? { badge: config.badgeText || '新春礼遇', title: '年货抢先囤', button: config.ctaText || '立即开抢' }
                                  : motionTheme === 'midyearsale'
                                    ? { badge: config.badgeText || '618 限时', title: '爆发开抢', button: config.ctaText || '立即抢购' }
                                    : { badge: config.badgeText || '中秋礼遇', title: '限时优惠', button: config.ctaText || '立即抢购' };
                              return (
                                <div className="relative z-10 h-full overflow-hidden rounded-2xl p-4">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  {motionTheme === 'valentine' ? <div className="motion-heart-core absolute right-5 top-5 text-2xl">💗</div> : null}
                                  {motionTheme === 'yeargoods' ? <div className="motion-festive-glow absolute right-4 top-4 h-14 w-14 rounded-full bg-[#F6C453]/20 blur-2xl" /> : null}
                                  <div className="absolute left-4 top-4 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-white/75">Promo focus</div>
                                  <div className="absolute inset-x-4 top-16 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-md">
                                    <div className="text-sm text-white/70">{ctaCopy.badge}</div>
                                    <div className="mt-1 text-3xl font-black tracking-[-0.04em] text-white">{ctaCopy.title}</div>
                                  </div>
                                  <div className="motion-cta-button absolute inset-x-4 bottom-5 rounded-2xl px-5 py-4 text-center text-sm font-semibold text-white shadow-[0_18px_40px_rgba(200,74,58,0.28)]" style={{ background: `linear-gradient(135deg, ${config.accent || '#C84A3A'} 0%, #E27757 100%)` }}>
                                    <div className="motion-cta-shine" />
                                    <span className="relative z-10">{ctaCopy.button}</span>
                                  </div>
                                </div>
                              );
                            }
                            default:
                              return (
                                <div className="relative z-10 h-full overflow-hidden rounded-2xl p-4">
                                  <div className="motion-scene-vignette absolute inset-0" />
                                  <div className="absolute inset-x-4 top-6 space-y-3">
                                    <div className="h-3 w-24 rounded-full bg-white/20" />
                                    <div className="h-10 w-36 rounded-2xl bg-white/12" />
                                  </div>
                                  <div className="absolute inset-x-4 bottom-5 space-y-2">
                                    <div className="h-2 rounded-full bg-white/15" />
                                    <div className="h-2 w-4/5 rounded-full bg-white/10" />
                                  </div>
                                </div>
                              );
                          }
                        };
                        return (
                          <div key={`${item?.name || 'motion'}-${idx}`} className={`rounded-[28px] border border-slate-200 p-5 overflow-hidden relative shadow-sm ${cardBg}`}>
                            <div className="text-base font-semibold">{item?.name || `动效 ${idx + 1}`}</div>
                            <div className={`mt-1 text-xs ${subText}`}>{scene}</div>
                            <div className={`mt-5 rounded-2xl bg-gradient-to-br ${gradients[idx % gradients.length]} border border-white/10 relative overflow-hidden`} style={{ minHeight: `${previewMinHeight}px` }}>
                              {renderMotionPreview()}
                            </div>
                            <div className={`mt-4 space-y-2 text-xs leading-6 ${subText}`}>
                              {item?.purpose ? <div>{item.purpose}</div> : null}
                              {item?.timeline ? <div>{item.timeline}</div> : null}
                            </div>
                            {!!item?.animationPlan?.length && (
                              <div className="mt-4 rounded-2xl border border-white/10 bg-white/10 p-3">
                                <div className={`text-[11px] uppercase tracking-[0.18em] ${subText}`}>Animation Objects</div>
                                <div className="mt-3 grid gap-2">
                                  {item.animationPlan.slice(0, 4).map((step: any, stepIdx: number) => (
                                    <div key={`${item?.name || 'motion'}-anim-${stepIdx}`} className="rounded-xl border border-white/10 bg-white/10 px-3 py-3">
                                      <div className="flex items-start justify-between gap-3">
                                        <div>
                                          <div className="text-sm font-medium text-white">{step?.label || step?.target || `动作 ${stepIdx + 1}`}</div>
                                          <div className={`mt-1 text-[11px] ${subText}`}>{step?.role || '-'}</div>
                                        </div>
                                        <div className="rounded-full border border-white/10 bg-white/10 px-2 py-1 text-[10px] text-white/80">
                                          {localizeAnimationPreset(step?.preset || '-')}
                                        </div>
                                      </div>
                                      <div className={`mt-2 flex flex-wrap gap-2 text-[11px] ${subText}`}>
                                        <span>{step?.durationMs || 0}ms</span>
                                        <span>delay {step?.delayMs || 0}ms</span>
                                        <span>{step?.loop ? 'loop' : 'once'}</span>
                                        <span>{step?.emphasis || 'controlled'}</span>
                                      </div>
                                      {!!step?.segments?.length && (
                                        <div className={`mt-2 space-y-1 text-[11px] ${subText}`}>
                                          {step.segments.map((segment: any, segIdx: number) => (
                                            <div key={`${step?.target || 'step'}-${segIdx}`}>
                                              {segIdx + 1}. {localizeAnimationPreset(segment?.preset || '-')} · {segment?.durationMs || 0}ms · delay {segment?.delayMs || 0}ms · {segment?.loop ? 'loop' : 'once'}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  <div className="rounded-[32px] border border-slate-200 bg-white p-6 md:p-7 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">生成依据 / Motion DSL</div>
                        <div className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                          这里展示的是本次需求实时生成出来的动效语义结构：先分析诉求信号，再规划场景族，最后编译为页面中的动效预览。
                        </div>
                      </div>
                      <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {strategyVisuals?.motion?.compiled?.engine || 'design-plan-css-motion-v2'}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 lg:grid-cols-2">
                      <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Applied Specs</div>
                        <div className="mt-3 space-y-2">
                          {(strategyVisuals?.motion?.specs || strategyVisuals?.motion?.intent?.specsApplied || []).map((spec: any) => (
                            <div key={spec?.id || spec?.description} className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                              <div className="text-sm font-medium text-slate-900">{spec?.id || 'spec'}</div>
                              {spec?.description ? <div className="mt-1 text-xs leading-6 text-slate-500">{spec.description}</div> : null}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Applied Enhancers</div>
                          {strategyVisuals?.motion?.registry?.profileId ? (
                            <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600">
                              {strategyVisuals.motion.registry.profileId}
                            </div>
                          ) : null}
                        </div>
                        <div className="mt-3 space-y-2">
                          {(strategyVisuals?.motion?.enhancement?.enhancersApplied || strategyVisuals?.motion?.intent?.enhancersApplied || []).map((enhancer: any) => (
                            <div key={enhancer?.id || enhancer?.description} className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                              <div className="text-sm font-medium text-slate-900">{enhancer?.id || 'enhancer'}</div>
                              <div className="mt-1 text-xs text-slate-500">{enhancer?.role || 'enhancer'}</div>
                              {enhancer?.description ? <div className="mt-1 text-xs leading-6 text-slate-500">{enhancer.description}</div> : null}
                            </div>
                          ))}
                        </div>
                        {!!strategyVisuals?.motion?.registry?.enabledIds?.length && (
                          <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-3 py-3">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Registry Enabled IDs</div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {strategyVisuals.motion.registry.enabledIds.map((id) => (
                                <span key={id} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">{id}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Project Motion Config</div>
                        <div className="flex flex-wrap gap-2">
                          {strategyVisuals?.motion?.projectConfig?.profileId ? (
                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600">
                              {strategyVisuals.motion.projectConfig.profileId}
                            </span>
                          ) : null}
                          {strategyVisuals?.motion?.registry?.projectConfigProfileId ? (
                            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600">
                              registry←{strategyVisuals.motion.registry.projectConfigProfileId}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-3 grid gap-3 md:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Detected Business</div>
                          <div className="mt-2 text-sm font-medium text-slate-900">{strategyVisuals?.motion?.projectConfig?.detected?.businessType || '-'}</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Detected Theme</div>
                          <div className="mt-2 text-sm font-medium text-slate-900">{strategyVisuals?.motion?.projectConfig?.detected?.theme || '-'}</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Config File</div>
                          <div className="mt-2 text-xs leading-6 text-slate-500">{strategyVisuals?.motion?.projectConfig?.path || 'motion/project.config.json'}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Skills Adapter</div>
                        <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600">
                          {strategyVisuals?.motion?.enhancement?.skillsAdapter?.status || 'disabled'}
                        </div>
                      </div>
                      <div className="mt-3 grid gap-3 md:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Mode</div>
                          <div className="mt-2 text-sm font-medium text-slate-900">{strategyVisuals?.motion?.enhancement?.skillsAdapter?.mode || '-'}</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Applied Skill</div>
                          <div className="mt-2 text-sm font-medium text-slate-900">
                            {strategyVisuals?.motion?.enhancement?.skillsAdapter?.appliedSkill?.name
                              || strategyVisuals?.motion?.enhancement?.skillsAdapter?.appliedSkill?.id
                              || '未接入'}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Command</div>
                          <div className="mt-2 text-xs leading-6 text-slate-500">{strategyVisuals?.motion?.enhancement?.skillsAdapter?.command || '-'}</div>
                        </div>
                      </div>
                      {!!strategyVisuals?.motion?.enhancement?.skillsAdapter?.appliedSkills?.length && (
                        <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-3 py-3">
                          <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Applied Skills</div>
                          <div className="mt-3 space-y-2">
                            {strategyVisuals.motion.enhancement.skillsAdapter.appliedSkills.map((skill: any) => (
                              <div key={skill?.id || skill?.name} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
                                <div className="text-sm font-medium text-slate-900">{skill?.name || skill?.id || 'skill'}</div>
                                <div className="mt-1 text-xs text-slate-500">{skill?.source || '-'}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 grid gap-4 xl:grid-cols-3">
                      {motionScenes.map((item: any, idx: number) => {
                        const analysis = item?.config?.analysis || {};
                        const preview = item?.config?.preview || {};
                        const sortedSignals = getSortedMotionSignals(analysis?.signals);
                        const topSignals = sortedSignals.slice(0, 3);
                        return (
                          <div key={`motion-dsl-${idx}`} className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="text-sm font-semibold text-slate-900">{item?.name || `场景 ${idx + 1}`}</div>
                                <div className="mt-1 text-xs text-slate-500">{item?.scene || '动效场景'}</div>
                              </div>
                              <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600">
                                #{analysis?.order || idx + 1}
                              </div>
                            </div>

                            <div className="mt-4 grid gap-2 sm:grid-cols-2">
                              <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Scene Family</div>
                                <div className="mt-2 text-sm font-medium text-slate-900">{analysis?.family || '-'}</div>
                              </div>
                              <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Preview Layout</div>
                                <div className="mt-2 text-sm font-medium text-slate-900">{preview?.layout || '-'}</div>
                              </div>
                            </div>

                            <div className="mt-4">
                              <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Top Signals</div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {topSignals.length ? topSignals.map(([signalKey, score]) => {
                                  const meta = getMotionSignalMeta(signalKey);
                                  return (
                                    <div key={signalKey} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                                      {meta.label} · {score}
                                    </div>
                                  );
                                }) : (
                                  <div className="text-xs text-slate-500">无信号数据</div>
                                )}
                              </div>
                            </div>

                            <div className="mt-4">
                              <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Timeline</div>
                              <div className="mt-2 text-sm leading-7 text-slate-600">{item?.timeline || '-'}</div>
                            </div>

                            <div className="mt-4">
                              <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Layers</div>
                              <div className="mt-2 space-y-2">
                                {(item?.layers || []).slice(0, 4).map((layer: string) => (
                                  <div key={layer} className="text-sm leading-7 text-slate-600">• {layer}</div>
                                ))}
                              </div>
                            </div>

                            <div className="mt-4">
                              <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Animation Plan</div>
                              <div className="mt-3 space-y-2">
                                {(item?.animationPlan || []).length ? (item.animationPlan || []).map((step: any, stepIdx: number) => (
                                  <div key={`anim-plan-${idx}-${stepIdx}`} className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                                    <div className="flex items-start justify-between gap-3">
                                      <div>
                                        <div className="text-sm font-medium text-slate-900">{step?.label || step?.target || `动作 ${stepIdx + 1}`}</div>
                                        <div className="mt-1 text-xs text-slate-500">{step?.role || '-'}</div>
                                      </div>
                                      <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] text-slate-600">
                                        {localizeAnimationPreset(step?.preset || '-')}
                                      </div>
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                                      <span>{step?.durationMs || 0}ms</span>
                                      <span>delay {step?.delayMs || 0}ms</span>
                                      <span>{step?.loop ? 'loop' : 'once'}</span>
                                      <span>{step?.emphasis || 'controlled'}</span>
                                    </div>
                                    {!!step?.segments?.length && (
                                      <div className="mt-2 space-y-1 text-[11px] text-slate-500">
                                        {step.segments.map((segment: any, segIdx: number) => (
                                          <div key={`seg-${idx}-${stepIdx}-${segIdx}`}>
                                            {segIdx + 1}. {localizeAnimationPreset(segment?.preset || '-')} · {segment?.durationMs || 0}ms · delay {segment?.delayMs || 0}ms · {segment?.loop ? 'loop' : 'once'}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )) : (
                                  <div className="text-sm text-slate-500">当前场景未生成 animation plan</div>
                                )}
                              </div>
                            </div>

                            <details className="mt-4 group">
                              <summary className="cursor-pointer list-none text-sm font-medium text-slate-700">
                                查看 DSL 细节
                              </summary>
                              <div className="mt-3 space-y-3">
                                {topSignals.map(([signalKey]) => {
                                  const meta = getMotionSignalMeta(signalKey);
                                  return (
                                    <div key={`dsl-meta-${signalKey}`} className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                                      <div className="text-sm font-medium text-slate-900">{meta.label}</div>
                                      <div className="mt-1 text-xs leading-6 text-slate-500">{meta.desc}</div>
                                    </div>
                                  );
                                })}
                                <pre className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-950 p-4 text-[11px] leading-6 text-slate-100">
{JSON.stringify(
  {
    analysis: item?.config?.analysis || {},
    preview: item?.config?.preview || {},
    durationMs: item?.durationMs,
    easing: item?.easing,
  },
  null,
  2
)}
                                </pre>
                              </div>
                            </details>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      ) : null}

      {/* Color Palette Section */}
      <section id="palette" className="py-20 relative">
        <div className="container">
          {(() => {
            const paletteOptions = (brief?.paletteOptions && brief.paletteOptions.length > 0
              ? brief.paletteOptions
              : [{
                  id: 'user-intent',
                  label: '从用户需求出发',
                  analysisLens: '完全从用户需求出发',
                  reasoning: brief?.analysisProcess?.colorReasoning || [],
                  palette: brief?.palette,
                }]) as Array<any>;
            const currentOption = paletteOptions.find((item) => item.id === activePaletteTab) || paletteOptions[0] || {};
            const palette = currentOption?.palette || brief?.palette;
            const rolePalettes = (palette?.rolePalettes && palette.rolePalettes.length > 0 ? palette.rolePalettes : []) as Array<any>;
            const seedColor = palette?.seedColor;
            const lightScheme = palette?.lightScheme || {};
            const darkScheme = palette?.darkScheme || {};
            const lightSchemeEntries = Object.entries(lightScheme as Record<string, string>);
            const darkSchemeEntries = Object.entries(darkScheme as Record<string, string>);
            const cssVariables = Object.entries((palette?.cssVariables || {}) as Record<string, string>);

            return (
              <>
                <div className="mb-16">
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
                        {palette?.systemName ? `${palette.systemName}` : 'Dynamic Color System'}
                      </h3>
                      <p className="text-lg text-slate-600 max-w-3xl">
                        {palette?.designIntent || 'Color system derived from user intent, seed color recommendation, and HCT / Material theme logic.'}
                      </p>
                    </div>
                    {currentOption?.id ? (
                      <div className="flex flex-wrap gap-3">
                        <a href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(currentOption, null, 2))}`} download={`${currentOption.id}.palette.json`} className="inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900">下载当前方案 JSON</a>
                        <a href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ id: currentOption?.id, label: currentOption?.label, analysisLens: currentOption?.analysisLens, palette: currentOption?.palette }, null, 2))}`} download={`${currentOption.id}.figma.json`} className="inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900">下载当前方案 Figma JSON</a>
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {paletteOptions.map((option) => {
                      const active = option?.id === (currentOption?.id || paletteOptions[0]?.id);
                      return (
                        <button key={option?.id || option?.label} type="button" onClick={() => setActivePaletteTab(option?.id || 'user-intent')} className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium transition ${active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900'}`}>
                          {option?.label || '方案'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[36px] border border-slate-200 bg-white p-8 shadow-sm">
                  <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 items-stretch">
                    <div className="rounded-[32px] bg-gradient-to-br from-[#1D0F19] via-[#351426] to-[#5F1D3E] p-8 text-white shadow-[0_30px_80px_rgba(111,31,66,0.28)]">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-white/60">Seed Color</div>
                      <div className="mt-6 flex items-center gap-6">
                        <span className="h-28 w-28 rounded-[28px] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.25)]" style={{ backgroundColor: seedColor?.hex || '#4666A8' }} />
                        <div>
                          <div className="text-2xl font-semibold text-white">{seedColor?.name || 'Fallback Seed'}</div>
                          <div className="mt-2 text-sm font-mono text-white/70">{seedColor?.hex || '#4666A8'}{seedColor?.oklch ? ` • ${seedColor.oklch}` : ''}</div>
                          <p className="mt-4 max-w-md text-sm leading-7 text-white/75">{seedColor?.reason || 'Primary seed extracted from user intent and expanded into a dynamic theme system.'}</p>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-[32px] border border-slate-200 bg-slate-50 p-7">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Color Intent</div>
                      <div className="mt-4 text-xl font-semibold leading-9 text-slate-900">{palette?.designIntent || '基于用户需求语义推荐种子色，并扩展为完整的动态主题系统。'}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-10 grid gap-6 xl:grid-cols-3">
                  {rolePalettes.map((paletteRole: any) => (
                    <div key={paletteRole.role} className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Role Palette</div>
                      <h5 className="mt-2 font-bold text-slate-900 text-lg uppercase">{paletteRole.role}</h5>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{paletteRole.description}</p>
                      <div className="mt-5 space-y-3">
                        {(paletteRole.tones || []).map((tone: any, idx: number) => (
                          <div key={`${paletteRole.role}-${idx}`} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <span className="h-11 w-11 rounded-2xl border border-white shadow-sm" style={{ backgroundColor: tone.hex || '#e2e8f0' }} />
                                <div>
                                  <div className="text-[11px] font-semibold">T{tone.tone ?? '--'}</div>
                                  <div className="font-mono text-xs text-slate-500">{tone.hex || ''}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-10 grid gap-6 xl:grid-cols-2">
                  <div className="rounded-[32px] border border-slate-200 bg-white p-7 shadow-sm">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Light Scheme</div>
                    <div className="mt-2 text-lg font-semibold text-slate-900">亮色主题角色</div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      {lightSchemeEntries.slice(0, 12).map(([key, value]) => (
                        <div key={`light-${key}`} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"><div className="flex items-center gap-3"><span className="h-10 w-10 rounded-2xl border border-white shadow-sm" style={{ backgroundColor: value || '#e2e8f0' }} /><div className="min-w-0"><div className="text-[11px] uppercase tracking-[0.12em] text-slate-400">{key}</div><div className="mt-1 truncate font-mono text-xs text-slate-600">{value}</div></div></div></div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-[32px] border border-slate-200 bg-[#13151B] p-7 text-white shadow-sm">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-white/45">Dark Scheme</div>
                    <div className="mt-2 text-lg font-semibold text-white">暗色主题角色</div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      {darkSchemeEntries.slice(0, 12).map(([key, value]) => (
                        <div key={`dark-${key}`} className="rounded-2xl border border-white/10 bg-white/5 p-4"><div className="flex items-center gap-3"><span className="h-10 w-10 rounded-2xl border border-white/10 shadow-sm" style={{ backgroundColor: value || '#334155' }} /><div className="min-w-0"><div className="text-[11px] uppercase tracking-[0.12em] text-white/40">{key}</div><div className="mt-1 truncate font-mono text-xs text-white/75">{value}</div></div></div></div>
                      ))}
                    </div>
                  </div>
                </div>

              </>
            );
          })()}

          {brief?.typography ? (
            <>
              <div className="mt-16 mb-10">
                <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Typography</h3>
                <p className="text-lg text-slate-600 max-w-3xl">基于用户需求与节庆语境，优先推荐更适合当前视觉表达的设计字体方向；重点是标题展示字与中文信息字的组合，而不是版式搭配本身。</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-8">
                <div className="flex items-start justify-between gap-6 flex-wrap">
                  <div>
                    <div className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Design Font Recommendations</div>
                    <p className="mt-2 text-sm text-slate-600 max-w-2xl">当前推荐更偏向标题字体气质、节庆情绪与品牌表达，同时用稳定的中文字体承接价格、利益点与正文信息，并补充更具艺术感的展示字体方向。</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleGenerateTypographyArt}
                      disabled={isGeneratingTypeImages}
                      className="inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50"
                    >
                      {isGeneratingTypeImages ? '生成中…' : '生成艺术字参考'}
                    </button>
                  </div>

                  </div>
                  {brief?.typography?.googleFontsUrl ? (<a className="inline-flex items-center text-sm text-slate-700 underline" href={brief.typography.googleFontsUrl} target="_blank" rel="noreferrer">Google Fonts URL</a>) : null}
                </div>

                {typographyArtMeta?.generatedAt ? (
                  <div className="mt-4 text-xs text-slate-500">
                    字体结果来源：当前 run 产物{typographyArtMeta.generatedAt ? ` · ${new Date(typographyArtMeta.generatedAt).toLocaleString()}` : ''}
                  </div>
                ) : null}

                {generatedTypeImages.length ? (
                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {generatedTypeImages.map((item) => (
                      <div key={item.model} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="mb-3 text-sm font-semibold text-slate-900">{item.label} 艺术字参考</div>
                        {item.url ? (
                          <img src={item.url} alt={`${item.label} typography art`} className="w-full rounded-xl border border-slate-200 object-cover" />
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">{item.error || '暂无结果'}</div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="mt-6 grid lg:grid-cols-3 gap-6">
                  {buildTypographyDirections(brief).map((direction, idx) => (
                    <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-lg transition-shadow">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{direction.label}</div>
                          <div className="mt-1 text-xs text-slate-500">标题字：{direction.headingFamily} · 信息字：{direction.bodyFamily}</div>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">{direction.badge}</span>
                      </div>
                      <div className="mt-3 text-xs text-slate-600 leading-relaxed">{direction.tone}</div>
                      <div className="mt-2 text-xs text-slate-500">适用：{direction.useCase}</div>
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Design rationale</div><div className="mt-2 text-sm text-slate-700 leading-6">{direction.rationale}</div></div>
                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Type preview</div>
                        <div className="mt-4 space-y-4">
                          <div style={{ fontFamily: direction.headingFallback, fontSize: direction.headingSize, fontWeight: direction.headingWeight, letterSpacing: direction.headingTracking, lineHeight: direction.headingLeading }} className="text-slate-900">{brief?.title ? `${brief.title}主标题` : '活动主标题'}</div>
                          <div style={{ fontFamily: direction.bodyFallback, fontSize: direction.bodySize, fontWeight: direction.bodyWeight, lineHeight: direction.bodyLeading }} className="text-slate-600">适合节庆活动主视觉、利益点标题与更具情绪表达的页面信息层。</div>
                        </div>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-600">标题 {direction.headingSize}</span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-600">字重 {direction.headingWeight}</span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-600">字距 {direction.headingTracking}</span>
                      </div>
                      <div className="mt-4 space-y-1 text-xs text-slate-500"><div>标题回退链：{direction.headingFallback}</div><div>正文回退链：{direction.bodyFallback}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* Analysis Process */}
      {brief?.analysisProcess ? (
        <section className="py-20 relative">
          <div className="container">
            <div className="mb-10">
              <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">分析过程</h3>
              <p className="text-lg text-slate-600 max-w-3xl">
                按“节日特征 / 面向人群 / 电商策略”推导色彩与字体，并结合素材证据。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {[
                ["节日特征", brief.analysisProcess.festivalTraits],
                ["面向人群", brief.analysisProcess.audience],
                ["电商策略", brief.analysisProcess.commerceStrategy],
                ["色彩推导", brief.analysisProcess.colorReasoning],
                ["字体推导", brief.analysisProcess.typographyReasoning],
              ].map(([title, arr]) => (
                <div key={title as any} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="text-sm font-semibold text-slate-900">{title as any}</div>
                  <ul className="mt-3 list-disc pl-5 text-slate-600 text-sm space-y-2">
                    {(Array.isArray(arr) ? arr : []).map((x: string, idx: number) => (
                      <li key={idx}>{x}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {Array.isArray(brief.analysisProcess.evidenceFromAssets) && brief.analysisProcess.evidenceFromAssets.length ? (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="text-sm font-semibold text-slate-900">素材证据（抽样）</div>
                <div className="mt-4 grid md:grid-cols-3 gap-4">
                  {brief.analysisProcess.evidenceFromAssets.slice(0, 6).map((e: any, idx: number) => (
                    <a
                      key={idx}
                      href={e.page_url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border border-slate-200 overflow-hidden hover:shadow-sm transition"
                    >
                      {e.image_url ? (
                        <img
                          src={e.image_url}
                          alt={e.site}
                          className="w-full h-40 object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-40 bg-slate-100" />
                      )}
                      <div className="p-3">
                        <div className="text-xs font-semibold text-slate-700">{e.site}</div>
                        <div className="mt-1 text-xs text-slate-500 line-clamp-3">{e.whyRelevant}</div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Organic Divider */}
      <div className="w-full h-20 bg-gradient-to-b from-transparent via-orange-50/30 to-transparent" />

      {/* Keywords Section */}
      <section id="keywords" className="py-20 relative">
        <div className="container">
          <div className="mb-16">
            <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              Design Keywords 2026
            </h3>
            <p className="text-lg text-slate-600 max-w-2xl">
              The vocabulary that shapes how designers think and create in 2026.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(brief?.keywords && brief.keywords.length ? brief.keywords : [
              'Imperfection',
              'Sensory',
              'Sculptural',
              'Immersive',
              'Maximalist',
              'Resonance'
            ]).map((kw) => (
              <div
                key={kw}
                className="p-6 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:shadow-lg transition-all duration-300"
              >
                <h5 className="font-bold text-slate-900 text-lg mb-2">
                  {kw}
                </h5>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Skipped Sites */}
      <section className="py-16 relative">
        <div className="container">
          <details className="rounded-2xl border border-slate-200 bg-white p-6">
            <summary className="cursor-pointer select-none font-semibold text-slate-900">
              Skipped sites ({skipped.length})
              <span className="ml-2 text-sm font-normal text-slate-500">(login walls / captcha / open failed)</span>
            </summary>
            <div className="mt-4 grid gap-3">
              {skipped.length === 0 ? (
                <div className="text-sm text-slate-600">No skipped sites for this run.</div>
              ) : (
                skipped
                  .filter((row) => String(row.site).toLowerCase() !== "undefined")
                  .map((row, idx) => (
                    <div
                      key={`${row.site}-${idx}`}
                      className="rounded-xl border border-slate-200 p-4 hover:border-slate-300"
                    >
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                        <div className="font-medium text-slate-900">{row.site}</div>
                        <div className="text-sm text-slate-600">{row.reason}</div>
                      </div>
                      {row.search_url ? (
                        <a
                          href={row.search_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 block text-sm text-slate-600 underline break-all"
                        >
                          {row.search_url}
                        </a>
                      ) : null}
                    </div>
                  ))
              )}
            </div>
          </details>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-12 bg-gradient-to-b from-white to-slate-50">
        <div className="container">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div>
              <p className="text-slate-600 text-sm">
                2026 Design Trends Moodboard • Curated from industry insights and Pantone predictions
              </p>
            </div>
            <div className="flex gap-6 mt-4 md:mt-0 text-sm text-slate-600">
              <a href="#" className="hover:text-slate-900 transition">About</a>
              <a href="#" className="hover:text-slate-900 transition">Sources</a>
              <a href="#" className="hover:text-slate-900 transition">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
