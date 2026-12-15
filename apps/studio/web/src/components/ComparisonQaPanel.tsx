import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, GitCompare, RefreshCw } from 'lucide-react';

interface VideoOption {
  label: string;
  path: string;
  url: string;
  sizeBytes: number;
}

interface ComparisonSample {
  timestampSec: number;
  refFrameUrl: string;
  genFrameUrl: string;
  ssim: number;
  psnrDb: number;
  colorHistogramSimilarity: number;
  luminanceDelta: number;
  compositeScore: number;
  visualDifferences: string[];
  suggestedCorrections: string[];
  category: string;
}

interface ComparisonReport {
  createdAt: string;
  reference: { fileName: string; width: number; height: number; durationSec: number; fps: number };
  generated: { fileName: string; width: number; height: number; durationSec: number; fps: number };
  metrics: {
    durationDeltaSec: number;
    resolutionMatch: boolean;
    fpsDelta: number;
    meanSsim: number;
    meanPsnrDb: number;
    meanColorSimilarity: number;
    overallSimilarityPct: number;
  };
  samples: ComparisonSample[];
  categorizedFindings: Array<{
    category: string;
    detail: string;
    action: string;
  }>;
  reportUrl: string;
}

export interface ComparisonQaPanelProps {
  defaultReferencePath?: string;
  defaultGeneratedPath?: string;
}

export const ComparisonQaPanel: React.FC<ComparisonQaPanelProps> = ({
  defaultReferencePath,
  defaultGeneratedPath,
}) => {
  const [refOptions, setRefOptions] = useState<VideoOption[]>([]);
  const [genOptions, setGenOptions] = useState<VideoOption[]>([]);
  const [refPath, setRefPath] = useState<string>(
    defaultReferencePath || 'public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4',
  );
  const [genPath, setGenPath] = useState<string>(defaultGeneratedPath || 'analysis/reconstructed-video.mp4');
  const [sampleCount, setSampleCount] = useState<number>(11);
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ComparisonReport | null>(null);

  const loadVideos = async () => {
    try {
      const r = await fetch('/api/reverse/samples');
      const d = (await r.json()) as { referenceVideos?: VideoOption[]; renderedVideos?: VideoOption[] };
      const refs = d.referenceVideos ?? [];
      const gens = d.renderedVideos ?? [];
      setRefOptions(refs);
      setGenOptions(gens);
      if (defaultReferencePath) setRefPath(defaultReferencePath);
      else if (refs.length > 0 && !refs.some((x) => x.path === refPath)) setRefPath(refs[0]!.path);

      if (defaultGeneratedPath) setGenPath(defaultGeneratedPath);
      else if (gens.length > 0 && !gens.some((x) => x.path === genPath)) setGenPath(gens[0]!.path);
    } catch {
      // Ignore transient error
    }
  };

  useEffect(() => {
    void loadVideos();
  }, [defaultReferencePath, defaultGeneratedPath]);

  const handleCompare = async () => {
    if (!refPath || !genPath) return;
    setIsComparing(true);
    setError(null);
    try {
      const res = await fetch('/api/qa/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceVideoPath: refPath,
          generatedVideoPath: genPath,
          sampleCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'So sánh thất bại.');
      setReport(data.report as ComparisonReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-6 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="text-lg font-semibold text-slate-50">Phase 8 — Visual QA Comparison (Gốc vs. Tái tạo)</h1>
          <p className="text-xs text-slate-400 mt-1">
            Đối chiếu khung hình cùng mốc thời gian bằng FFmpeg SSIM, PSNR, Color Histogram & Luminance để đánh giá độ
            tương đồng tái tạo.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5 text-xs">
          <label className="flex flex-col gap-1 text-slate-400">
            <span>Video gốc (Reference)</span>
            <select
              value={refPath}
              onChange={(e) => setRefPath(e.target.value)}
              className="bg-[#141822] text-slate-100 border border-white/[0.1] rounded-lg px-2.5 py-1.5 max-w-[240px]"
            >
              {refOptions.map((o) => (
                <option key={o.path} value={o.path}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-slate-400">
            <span>Video tái tạo (Generated MP4)</span>
            <select
              value={genPath}
              onChange={(e) => setGenPath(e.target.value)}
              className="bg-[#141822] text-slate-100 border border-white/[0.1] rounded-lg px-2.5 py-1.5 max-w-[240px]"
            >
              {genOptions.length === 0 ? (
                <option value={genPath}>{genPath}</option>
              ) : (
                genOptions.map((o) => (
                  <option key={o.path} value={o.path}>
                    {o.label}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-slate-400">
            <span>Mốc kiểm tra</span>
            <input
              type="number"
              min={3}
              max={20}
              value={sampleCount}
              onChange={(e) => setSampleCount(Number(e.target.value) || 11)}
              className="w-16 bg-[#141822] text-slate-100 border border-white/[0.1] rounded-lg px-2 py-1.5 font-mono"
            />
          </label>

          <button
            type="button"
            disabled={isComparing || !refPath || !genPath}
            onClick={() => void handleCompare()}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isComparing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <GitCompare className="w-3.5 h-3.5" />}
            <span>{isComparing ? 'Đang so sánh...' : 'Chạy So sánh QA'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {report ? (
        <>
          {/* Summary Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Overall Similarity', value: `${report.metrics.overallSimilarityPct}%` },
              { label: 'Mean SSIM', value: report.metrics.meanSsim.toFixed(3) },
              { label: 'Color Histogram', value: `${(report.metrics.meanColorSimilarity * 100).toFixed(1)}%` },
              { label: 'Duration Delta', value: `${report.metrics.durationDeltaSec.toFixed(2)}s` },
              { label: 'Mean PSNR', value: `${report.metrics.meanPsnrDb.toFixed(1)} dB` },
            ].map((m) => (
              <div key={m.label} className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-1">
                <span className="text-[11px] text-slate-400">{m.label}</span>
                <span className="text-xl font-semibold font-mono tabular-nums text-slate-50">{m.value}</span>
              </div>
            ))}
          </div>

          {/* Categorized Findings */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">Phát hiện & Gợi ý tối ưu</h2>
              <a
                href={report.reportUrl}
                download="reconstruction-comparison.md"
                className="text-xs text-amber-400 hover:underline flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải reconstruction-comparison.md</span>
              </a>
            </div>
            <div className="flex flex-col gap-2">
              {report.categorizedFindings.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-[#0F131C] border border-white/[0.08] flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Không phát hiện sai lệch nghiêm trọng giữa video gốc và video tái tạo.</span>
                </div>
              ) : (
                report.categorizedFindings.map((f, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[#0F131C] border border-white/[0.08] flex items-start gap-2.5 text-xs"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono font-semibold text-slate-100">[{f.category}]</span>
                      <span className="text-slate-300">{f.detail}</span>
                      <span className="text-slate-400">Khắc phục: {f.action}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Side-by-Side Frame Pairs */}
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Đối chiếu từng mốc thời gian ({report.samples.length} cặp khung hình)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {report.samples.map((p) => (
                <div
                  key={p.timestampSec}
                  className="p-3.5 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-amber-400 font-semibold">t = {p.timestampSec.toFixed(1)}s</span>
                    <span className="text-slate-300">
                      SSIM {p.ssim.toFixed(3)} · Color {(p.colorHistogramSimilarity * 100).toFixed(0)}% · ΔLum{' '}
                      {(p.luminanceDelta * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <img
                        src={p.refFrameUrl}
                        alt={`Ref ${p.timestampSec}s`}
                        className="w-full aspect-[9/16] max-h-56 object-contain rounded-lg bg-black border border-white/[0.08]"
                      />
                      <span className="text-[11px] text-center text-slate-400">Video gốc</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <img
                        src={p.genFrameUrl}
                        alt={`Gen ${p.timestampSec}s`}
                        className="w-full aspect-[9/16] max-h-56 object-contain rounded-lg bg-black border border-white/[0.08]"
                      />
                      <span className="text-[11px] text-center text-slate-400">Video tái tạo</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="p-12 rounded-xl border border-dashed border-white/[0.1] text-center flex flex-col items-center gap-3">
          <GitCompare className="w-7 h-7 text-slate-500" />
          <p className="text-sm text-slate-300">
            Chọn video gốc và video tái tạo (MP4), sau đó nhấn “Chạy So sánh QA” để đối chiếu trực quan và đo SSIM/Color.
          </p>
        </div>
      )}
    </div>
  );
};
