import { useEffect, useMemo, useRef, useState } from 'react';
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
    generated?: Array<{
      name: string;
      scene: string;
      layers: string[];
      timeline: string;
      durationMs: number;
      easing: string;
      purpose: string;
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

type MotionTheme = 'midautumn' | 'valentine' | 'yeargoods' | 'generic';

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
  return 'generic';
}

function inferMotionKind(text: string): 'glow' | 'float' | 'enter' | 'pop' | 'shimmer' | 'generic' {
  const value = text.toLowerCase();
  if (/扩散|呼吸|月晕|光感|波纹/.test(text)) return 'glow';
  if (/浮动|漂移|漂浮|轻微上浮|缓动/.test(text)) return 'float';
  if (/进场|渐进|渐显|淡入|显现|出现顺序/.test(text)) return 'enter';
  if (/弹出|弹入|脉冲|按钮|cta|强调/.test(value + text)) return 'pop';
  if (/扫光|高亮|闪现|闪烁/.test(text)) return 'shimmer';
  return 'generic';
}

function renderBriefMotionPreview(text: string, idx: number) {
  const kind = inferMotionKind(text);
  const title = ['Moon / Glow', 'Float', 'Enter', 'Pop', 'Shimmer', 'Motion'][idx % 6];

  if (kind === 'glow') {
    return (
      <div className="relative h-44 overflow-hidden rounded-[24px] border border-amber-100 bg-[radial-gradient(circle_at_top,#fff7db,transparent_45%),linear-gradient(180deg,#fffaf0_0%,#f6ead0_100%)]">
        <div className="absolute left-1/2 top-10 h-20 w-20 -translate-x-1/2 rounded-full bg-[#F6D36D] opacity-95 shadow-[0_0_45px_rgba(246,211,109,0.65)]" style={{ animation: 'briefGlowPulse 2.8s ease-in-out infinite' }} />
        <div className="absolute left-1/2 top-10 h-20 w-20 -translate-x-1/2 rounded-full border border-[#F3C95C]/70" style={{ animation: 'briefHaloExpand 2.8s ease-out infinite' }} />
        <div className="absolute left-1/2 top-10 h-20 w-20 -translate-x-1/2 rounded-full border border-[#F3C95C]/40" style={{ animation: 'briefHaloExpand 2.8s ease-out 0.9s infinite' }} />
        <div className="absolute inset-x-0 bottom-5 text-center text-xs font-medium uppercase tracking-[0.24em] text-amber-700/70">Glow / Breathing</div>
      </div>
    );
  }

  if (kind === 'float') {
    return (
      <div className="relative h-44 overflow-hidden rounded-[24px] border border-sky-100 bg-[linear-gradient(180deg,#f6fbff_0%,#e7f2ff_100%)]">
        <div className="absolute left-10 top-16 h-16 w-16 rounded-full bg-white/90 shadow-[0_20px_40px_rgba(96,165,250,0.18)]" style={{ animation: 'briefFloatY 3.2s ease-in-out infinite' }} />
        <div className="absolute left-1/2 top-10 h-20 w-20 -translate-x-1/2 rounded-full bg-sky-200/90 shadow-[0_20px_50px_rgba(56,189,248,0.25)]" style={{ animation: 'briefFloatY 3.6s ease-in-out 0.3s infinite' }} />
        <div className="absolute right-10 top-20 h-12 w-12 rounded-full bg-cyan-100 shadow-[0_16px_32px_rgba(34,211,238,0.18)]" style={{ animation: 'briefFloatY 2.9s ease-in-out 0.5s infinite' }} />
        <div className="absolute inset-x-0 bottom-5 text-center text-xs font-medium uppercase tracking-[0.24em] text-sky-700/70">Floating Elements</div>
      </div>
    );
  }

  if (kind === 'enter') {
    return (
      <div className="relative h-44 overflow-hidden rounded-[24px] border border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f5f7fb_100%)]">
        {[0, 1, 2].map((n) => (
          <div
            key={n}
            className="absolute left-1/2 h-10 w-40 -translate-x-1/2 rounded-2xl bg-slate-900/90 shadow-[0_20px_40px_rgba(15,23,42,0.12)]"
            style={{ top: `${40 + n * 28}px`, animation: `briefEnterUp 2.4s ease-out ${n * 0.18}s infinite` }}
          />
        ))}
        <div className="absolute inset-x-0 bottom-5 text-center text-xs font-medium uppercase tracking-[0.24em] text-slate-600">Sequential Entrance</div>
      </div>
    );
  }

  if (kind === 'pop') {
    return (
      <div className="relative h-44 overflow-hidden rounded-[24px] border border-rose-100 bg-[linear-gradient(180deg,#fff7f7_0%,#ffe9e9_100%)]">
        <div className="absolute left-6 top-6 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_18px_36px_rgba(244,63,94,0.28)]" style={{ animation: 'briefPopIn 2.2s ease-out infinite' }}>CTA</div>
        <div className="absolute inset-x-6 bottom-6 rounded-[24px] bg-white/85 p-5 shadow-[0_20px_40px_rgba(244,63,94,0.12)] backdrop-blur">
          <div className="text-xs uppercase tracking-[0.22em] text-rose-400">Focus</div>
          <div className="mt-2 text-3xl font-black tracking-[-0.04em] text-slate-900" style={{ animation: 'briefPulseScale 2.2s ease-in-out infinite' }}>¥299</div>
        </div>
      </div>
    );
  }

  if (kind === 'shimmer') {
    return (
      <div className="relative h-44 overflow-hidden rounded-[24px] border border-violet-100 bg-[linear-gradient(180deg,#faf5ff_0%,#f4edff_100%)]">
        <div className="absolute inset-x-6 top-10 h-12 rounded-2xl bg-violet-200/65" />
        <div className="absolute inset-x-6 top-10 h-12 -translate-x-full bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.88),transparent)]" style={{ animation: 'briefShimmer 2.4s linear infinite' }} />
        <div className="absolute inset-x-10 bottom-10 h-3 rounded-full bg-violet-200/70" />
        <div className="absolute inset-x-0 bottom-5 text-center text-xs font-medium uppercase tracking-[0.24em] text-violet-700/70">Highlight Sweep</div>
      </div>
    );
  }

  return (
    <div className="relative h-44 overflow-hidden rounded-[24px] border border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
      <div className="absolute left-1/2 top-14 h-16 w-16 -translate-x-1/2 rounded-2xl bg-slate-900/90 shadow-[0_20px_40px_rgba(15,23,42,0.14)]" style={{ animation: 'briefPulseScale 2.6s ease-in-out infinite' }} />
      <div className="absolute inset-x-0 bottom-5 text-center text-xs font-medium uppercase tracking-[0.24em] text-slate-600">Generic Motion</div>
    </div>
  );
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
            <a href="#trends" className="hover:text-slate-900 transition">Trends</a>
            <a href="#palette" className="hover:text-slate-900 transition">Colors</a>
            <a href="#keywords" className="hover:text-slate-900 transition">Keywords</a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 relative">
        <div className="container">
          <div className="max-w-3xl">
            <div className="mb-6 inline-block">
              <span className="text-sm font-semibold text-slate-600 uppercase tracking-wider">
                Design Trends 2026
              </span>
            </div>
            <h2 className="text-6xl md:text-7xl font-bold mb-6 leading-tight text-slate-900">
              Balance &<br />
              <span className="bg-gradient-to-r from-purple-600 via-emerald-600 to-orange-600 bg-clip-text text-transparent">
                Resonance
              </span>
            </h2>
            <p className="text-xl text-slate-600 mb-8 leading-relaxed">
              Explore the visual language of 2026: where minimalist serenity meets bold expression, where imperfection becomes intentional, and where technology embraces artistry.
            </p>
            <div className="flex gap-4">
              <button className="px-8 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition font-medium">
                Explore Trends
              </button>
              <button className="px-8 py-3 border border-slate-300 text-slate-900 rounded-lg hover:border-slate-400 transition font-medium">
                View Palette
              </button>
            </div>
          </div>
        </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <ChevronDown className="text-slate-400" size={24} />
        </div>
      </section>

      {/* Organic Divider */}
      <div className="w-full h-20 bg-gradient-to-b from-transparent via-purple-50/30 to-transparent" />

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
                  <div className="grid lg:grid-cols-[1.1fr_1.4fr] gap-8 items-start">
                    <div>
                      <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">{section.title}</div>
                      <div className="mt-4 text-base leading-8 text-slate-700 whitespace-pre-wrap">{section.body}</div>
                      {preferredSource?.query ? (
                        <div className="mt-6 rounded-2xl bg-slate-50 p-4 border border-slate-200">
                          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Search Query</div>
                          <div className="mt-2 text-sm text-slate-700">{preferredSource.query}</div>
                          {preferredSource?.source ? <div className="mt-2 text-xs text-slate-500">Representative Source: {preferredSource.source}</div> : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-8">
                      {section.sources.filter((site) => site?.source).map((site) => (
                        <div key={`${section.id}-${site.source}`} className="rounded-3xl border border-slate-200 bg-slate-50/70 p-4 md:p-5">
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div>
                              <div className="text-sm font-semibold text-slate-900">{site.source}</div>
                              {site.query ? <div className="mt-1 text-xs text-slate-500">Query: {site.query}</div> : null}
                            </div>
                            <div className="text-xs text-slate-500 text-right">
                              <div>截取屏序：{(site.screenIndexes || [1, 3, 5]).join(' / ') || '—'}</div>
                              {site.status && site.status !== 'ok' ? <div className="mt-1 text-amber-600">{site.status}{site.reason ? ` · ${site.reason}` : ''}</div> : null}
                            </div>
                          </div>

                          {site.pageUrl ? (
                            <div className="mt-3 text-xs text-slate-500 break-all">Search Page: <a href={site.pageUrl} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2">{site.pageUrl}</a></div>
                          ) : null}

                          {site.shots?.length && site.status !== 'skipped' ? (
                            <div className="mt-4 grid gap-4 md:grid-cols-3">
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
                                <div className="mt-2 text-xs text-slate-500">{site.source} · 第{(site.screenIndexes || [1,3,5])[idx] || idx + 1}屏</div>
                              </button>
                            ))}
                            </div>
                          ) : (
                            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-5 text-sm text-slate-500">
                              {site.status === 'skipped' ? '该来源本次被验证 / 验证码 / 登录流程拦截，保留检索页链接但不作为有效参考截图。' : '该来源本次未抓到可展示截图。'}
                            </div>
                          )}

                          {site.note ? (
                            <div className="mt-4 text-xs text-slate-500">{site.note}</div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                );
              })}

              <div className="rounded-[32px] border border-slate-200 bg-white p-8 md:p-10 shadow-sm">
                <div className="grid lg:grid-cols-[1fr_1.45fr] gap-8 items-start">
                  <div>
                    <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">动效交互动态</div>
                    <div className="mt-4 text-base leading-8 text-slate-700 whitespace-pre-wrap">
                      {Array.isArray(strategyVisuals?.motion?.generated) && strategyVisuals.motion.generated.length > 0
                        ? strategyVisuals.motion.generated.map((item: any) => `${item?.name}：${item?.purpose || item?.scene || ''}`).join('；')
                        : (Array.isArray(brief.strategy.motion) ? brief.strategy.motion.join('；') : '')}
                    </div>
                    {strategyVisuals?.motion?.prompt ? (
                      <div className="mt-6 rounded-2xl bg-slate-50 p-4 border border-slate-200">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Motion Prompt</div>
                        <div className="mt-2 text-sm text-slate-700">{strategyVisuals.motion.prompt}</div>
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-6">
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {(strategyVisuals?.motion?.generated || []).map((item: any, idx: number) => {
                        const motionTheme = inferMotionTheme(brief, meta, strategyVisuals);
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
                        const renderMotionPreview = () => {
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
                                <div className="relative z-10 flex h-full items-center justify-center text-sm text-white/60">暂无预览</div>
                              );
                          }
                        };
                        return (
                          <div key={`${item?.name || 'motion'}-${idx}`} className={`rounded-2xl border border-slate-200 p-5 overflow-hidden relative ${cardBg}`}>
                            <div className="text-sm font-semibold">{item?.name || `动效 ${idx + 1}`}</div>
                            <div className={`mt-1 text-xs ${subText}`}>{scene}</div>
                            <div className={`mt-5 h-48 rounded-2xl bg-gradient-to-br ${gradients[idx % gradients.length]} border border-white/10 relative overflow-hidden`}>
                              {renderMotionPreview()}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-5 md:p-6">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Motion Notes</div>
                      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {(strategyVisuals?.motion?.generated || []).map((item: any, idx: number) => {
                          const layers = Array.isArray(item?.layers) ? item.layers.join(' · ') : '';
                          return (
                            <div key={`motion-note-${idx}`} className="rounded-2xl border border-slate-200 bg-white p-4">
                              <div className="text-sm font-semibold text-slate-900">{item?.name || `动效 ${idx + 1}`}</div>
                              <div className="mt-1 text-xs text-slate-500">{item?.scene || '动效场景'}</div>
                              {item?.purpose ? <div className="mt-3 text-sm text-slate-700">{item.purpose}</div> : null}
                              {item?.timeline ? <div className="mt-2 text-xs text-slate-500">{item.timeline}</div> : null}
                              {layers ? <div className="mt-2 text-xs text-slate-500">{layers}</div> : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {brief?.strategy?.motion?.length ? (
        <section id="motion" className="py-20 relative">
          <div className="container">
            <div className="mb-10">
              <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Motion</h3>
              <p className="text-lg text-slate-600 max-w-3xl">这里展示当前报告里的动效建议内容。它们来自 brief 的策略分析，用于说明页面/海报适合采用什么样的动态表达，不等于已经生成了可播放动画。</p>
            </div>

            <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Motion Recommendations</div>
                  <div className="mt-2 text-lg font-semibold text-slate-900">当前 run 的动效策略建议</div>
                </div>
                <div className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-500">{brief.strategy.motion.length} items</div>
              </div>

              <style>{`
                @keyframes briefGlowPulse { 0%,100% { transform: translateX(-50%) scale(0.92); opacity: .82; } 50% { transform: translateX(-50%) scale(1.06); opacity: 1; } }
                @keyframes briefHaloExpand { 0% { transform: translateX(-50%) scale(.7); opacity: .0; } 20% { opacity: .45; } 100% { transform: translateX(-50%) scale(1.85); opacity: 0; } }
                @keyframes briefFloatY { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
                @keyframes briefEnterUp { 0%,15% { opacity: 0; transform: translateX(-50%) translateY(18px); } 30%,80% { opacity: 1; transform: translateX(-50%) translateY(0); } 100% { opacity: 0; transform: translateX(-50%) translateY(-8px); } }
                @keyframes briefPopIn { 0%,100% { transform: scale(.92); } 22% { transform: scale(1.08); } 36% { transform: scale(1); } }
                @keyframes briefPulseScale { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
                @keyframes briefShimmer { 0% { transform: translateX(-120%); } 100% { transform: translateX(220%); } }
              `}</style>

              <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {brief.strategy.motion.map((item, idx) => (
                  <div key={`brief-motion-${idx}`} className="group rounded-[28px] border border-slate-200 bg-slate-50/80 p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-lg">
                    <div className="flex items-center justify-between gap-3">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-sm font-semibold text-white shadow-sm">
                        {idx + 1}
                      </div>
                      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Motion Preview</div>
                    </div>
                    <div className="mt-4">
                      {renderBriefMotionPreview(item, idx)}
                    </div>
                    <p className="mt-4 text-base leading-7 text-slate-800">{item}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm leading-6 text-slate-500">
                提示：这里的预览是根据动效建议文本自动映射的可视化 demo，用来帮助快速理解节奏和方向，不代表最终交付动画稿。
              </div>
            </div>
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

                {cssVariables.length ? (
                  <div className="mt-10 rounded-[32px] border border-slate-200 bg-white p-7 shadow-sm">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">CSS Variables</div>
                        <div className="mt-2 text-lg font-semibold text-slate-900">工程化输出 Token</div>
                      </div>
                      <div className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-500">{cssVariables.length} tokens</div>
                    </div>
                    <div className="mt-5 grid gap-3">
                      {cssVariables.slice(0, 16).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-4"><div className="min-w-0"><div className="truncate font-mono text-xs text-slate-700">{key}</div><div className="mt-1 truncate text-xs text-slate-500">Material theme token</div></div><div className="flex items-center gap-3 shrink-0"><span className="h-9 w-9 rounded-2xl border border-white shadow-sm" style={{ backgroundColor: value || '#e2e8f0' }} /><span className="font-mono text-xs text-slate-600">{value}</span></div></div>
                      ))}
                    </div>
                  </div>
                ) : null}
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

      {/* Strategy Panel (8 dimensions) */}
      {brief?.strategy ? (
        <section className="py-20 relative">
          <div className="container">
            <div className="mb-10">
              <h3 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">策略面板</h3>
              <p className="text-lg text-slate-600 max-w-3xl">
                按“核心心智、视觉色调、图形形态语言、质感材质光影、动效交互动态、文案语感调性、字体字型排版、策略解读与场景侧重”整理。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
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
                <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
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
