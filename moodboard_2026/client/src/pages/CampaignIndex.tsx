import { useEffect, useState } from "react";

type CampaignNode = {
  key: string;
  name: string;
  runId: string;
  query: string;
  enKeywords?: string[];
};

type CampaignIndex = {
  title: string;
  generatedAt: string;
  nodes: CampaignNode[];
};

export default function CampaignIndexPage() {
  const [data, setData] = useState<CampaignIndex | null>(null);

  useEffect(() => {
    fetch("/design-plan/campaign_index.json")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="container py-12">
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900">
          {data?.title || "Design Plan · Campaign Index"}
        </h1>
        <p className="mt-3 text-slate-600 max-w-3xl">
          选择一个营销节点进入对应的 moodboard 结果页（每个节点一个 run，可回溯历史）。
        </p>
        {data?.generatedAt ? (
          <div className="mt-2 text-sm text-slate-400 font-mono">
            generatedAt: {new Date(data.generatedAt).toLocaleString()}
          </div>
        ) : null}
      </header>

      <main className="container pb-20">
        <div className="grid md:grid-cols-3 gap-6">
          {(data?.nodes || []).map((n) => (
            <a
              key={n.key}
              href={`/?run=${encodeURIComponent(n.runId)}`}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-lg transition"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                电商节点
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {n.name}
              </div>
              <div className="mt-3 text-sm text-slate-600">
                {n.query}
              </div>
              <div className="mt-4 text-xs text-slate-400 font-mono break-all">
                run: {n.runId}
              </div>
              {n.enKeywords?.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {n.enKeywords.slice(0, 5).map((k) => (
                    <span
                      key={k}
                      className="px-2 py-1 rounded-full bg-slate-100 text-slate-700 text-xs"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-6 text-sm text-slate-700 underline">
                打开 moodboard →
              </div>
            </a>
          ))}
        </div>

        {!data ? (
          <div className="mt-8 text-sm text-slate-600">
            未加载到 campaign_index.json。请确认已生成并发布文件：
            <code className="font-mono">client/public/design-plan/campaign_index.json</code>
          </div>
        ) : null}
      </main>
    </div>
  );
}
