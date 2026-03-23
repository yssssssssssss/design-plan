import { useEffect, useMemo, useState } from 'react';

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

export default function HistoryIndexPage() {
  const [historyRuns, setHistoryRuns] = useState<RunListItem[]>([]);
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'ready' | 'fallback'>('all');

  useEffect(() => {
    fetch('/design-plan/runs.json')
      .then((r) => r.json())
      .then((data) => setHistoryRuns(Array.isArray(data?.runs) ? data.runs : []))
      .catch(() => setHistoryRuns([]));
  }, []);

  const filteredHistoryRuns = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    return historyRuns.filter((run) => {
      const matchesFilter = historyFilter === 'all' ? true : historyFilter === 'ready' ? Boolean(run.analysisReady) : !run.analysisReady;
      if (!matchesFilter) return false;
      if (!q) return true;
      const haystack = [run.runId, run.title, run.query, run.driver, ...(run.sites || [])].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [historyRuns, historyQuery, historyFilter]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="container py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Design Plan</div>
            <h1 className="mt-2 text-4xl md:text-5xl font-bold text-slate-900">历史任务索引</h1>
            <p className="mt-3 max-w-3xl text-slate-600">这里是独立的历史索引页。先筛选和挑选 run，再跳转到对应的项目详情页。</p>
          </div>
          <a href="/" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 hover:border-slate-300">打开最新项目</a>
        </div>
      </header>

      <main className="container pb-20">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">History Index</div>
              <div className="mt-2 text-2xl font-bold text-slate-900">全部运行记录</div>
              <div className="mt-2 text-sm text-slate-600">读取 <code className="font-mono">/design-plan/runs.json</code>，点击卡片进入单个 run 详情页。</div>
            </div>
            <div className="text-xs text-slate-500">{filteredHistoryRuns.length} / {historyRuns.length} runs</div>
          </div>

          <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <input
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="搜索 runId / query / title / driver"
              className="w-full md:max-w-md rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-slate-300 focus:bg-white"
            />
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: '全部' },
                { key: 'ready', label: 'analysis ready' },
                { key: 'fallback', label: 'fallback / skipped' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setHistoryFilter(item.key as 'all' | 'ready' | 'fallback')}
                  className={`rounded-full px-3 py-2 text-xs font-medium transition ${historyFilter === item.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredHistoryRuns.slice(0, 60).map((run) => (
              <a
                key={run.runId}
                href={`/?run=${encodeURIComponent(run.runId)}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                  {run.cover ? (
                    <img src={run.cover} alt={run.title || run.query || run.runId} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" loading="lazy" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">No cover</div>
                  )}
                </div>
                <div className="p-4">
                  <div className="line-clamp-1 text-sm font-semibold text-slate-900">{run.title || run.query || run.runId}</div>
                  {run.query ? <div className="mt-1 line-clamp-1 text-xs text-slate-500">query: {run.query}</div> : null}
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
                    {run.analysisReady ? <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">analysis ready</span> : <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-700">fallback / skipped</span>}
                    {run.driver ? <span className="rounded-full bg-slate-100 px-2 py-1">{run.driver}</span> : null}
                    {run.counts?.results != null ? <span className="rounded-full bg-slate-100 px-2 py-1">results {run.counts.results}</span> : null}
                    {run.skippedCount != null ? <span className="rounded-full bg-slate-100 px-2 py-1">skipped {run.skippedCount}</span> : null}
                    {run.siteCount != null ? <span className="rounded-full bg-slate-100 px-2 py-1">sites {run.siteCount}</span> : null}
                    {run.hasTypographyArt ? <span className="rounded-full bg-fuchsia-50 px-2 py-1 text-fuchsia-700">type {run.typographyModelCount || 1}</span> : null}
                    {run.hasStrategyVisuals ? <span className="rounded-full bg-sky-50 px-2 py-1 text-sky-700">strategy visuals</span> : null}
                  </div>
                  <div className="mt-3 text-xs text-slate-400 font-mono line-clamp-1">{run.runId}</div>
                  {run.createdAt ? <div className="mt-1 text-xs text-slate-400">{new Date(run.createdAt).toLocaleString()}</div> : null}
                </div>
              </a>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
