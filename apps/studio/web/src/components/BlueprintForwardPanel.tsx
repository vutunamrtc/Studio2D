import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  Film,
  Play,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react';
import type { Character, CriticReport, Script, Timeline } from '../../../../../packages/core/index.js';

interface BlueprintIssue {
  severity: 'error' | 'warning';
  code: string;
  path: string;
  message: string;
  suggestion?: string;
}

interface ResolvedAssetEntry {
  id: string;
  kind: string;
  label: string;
  declaredSource: string;
  resolvedSource: string | null;
  status: 'resolved' | 'missing' | 'remapped';
  required: boolean;
  reason?: string;
  suggestedAlternatives: string[];
}

interface AssetResolutionReport {
  allRequiredResolved: boolean;
  resolvedCount: number;
  missingCount: number;
  remappedCount: number;
  entries: ResolvedAssetEntry[];
  missingAssets: ResolvedAssetEntry[];
}

interface BlueprintParseResponse {
  ok: boolean;
  valid: boolean;
  issues: BlueprintIssue[];
  assetResolution: AssetResolutionReport | null;
  compiled: {
    script: Script;
    characters: Character[];
    timeline: Timeline;
    srt: string;
    critic: CriticReport;
    blockedByMissingAssets: boolean;
  } | null;
}

export interface BlueprintForwardPanelProps {
  blueprintMarkdown: string;
  onBlueprintMarkdownChange: (md: string) => void;
  referenceAudioPath?: string;
  onLoadProjectToStage: (payload: {
    script: Script;
    characters: Character[];
    timeline: Timeline;
    srt: string;
  }) => void;
  onExportedMp4: (mp4Path: string, mp4Url: string) => void;
  captureWebglFrames?: (
    timeline: Timeline,
    onProgress: (pct: number) => void,
  ) => Promise<{ frameDataUrls: string[]; fps: number; width: number; height: number } | null>;
}

export const BlueprintForwardPanel: React.FC<BlueprintForwardPanelProps> = ({
  blueprintMarkdown,
  onBlueprintMarkdownChange,
  referenceAudioPath,
  onLoadProjectToStage,
  onExportedMp4,
  captureWebglFrames,
}) => {
  const [parseResult, setParseResult] = useState<BlueprintParseResponse | null>(null);
  const [assetOverrides, setAssetOverrides] = useState<Record<string, string>>({});
  const [confirmMissing, setConfirmMissing] = useState<boolean>(false);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string>('');
  const [exportedVideo, setExportedVideo] = useState<{ mp4Path: string; mp4Url: string } | null>({
    mp4Path: 'analysis/reconstructed-video.mp4',
    mp4Url: '/analysis/reconstructed-video.mp4',
  });
  const [useReferenceAudio, setUseReferenceAudio] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const runParseAndCompile = async (
    md: string,
    overrides = assetOverrides,
    allowMissing = confirmMissing,
  ) => {
    if (!md.trim()) return;
    setIsParsing(true);
    setError(null);
    try {
      const res = await fetch('/api/blueprint/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markdown: md,
          assetOverrides: overrides,
          confirmMissing: allowMissing,
        }),
      });
      const data = (await res.json()) as BlueprintParseResponse;
      if (!res.ok) throw new Error((data as unknown as { error?: string }).error ?? 'Lỗi parse blueprint.');
      setParseResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsParsing(false);
    }
  };

  const loadDefaultBlueprint = async () => {
    setError(null);
    try {
      const r = await fetch('/api/blueprint/default');
      const d = (await r.json()) as { markdown?: string };
      if (d.markdown) {
        onBlueprintMarkdownChange(d.markdown);
        await runParseAndCompile(d.markdown, {}, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    if (blueprintMarkdown.trim()) {
      void runParseAndCompile(blueprintMarkdown);
    } else {
      void loadDefaultBlueprint();
    }
  }, []);

  const handleLoadIntoStage = () => {
    if (!parseResult?.compiled) return;
    onLoadProjectToStage({
      script: parseResult.compiled.script,
      characters: parseResult.compiled.characters,
      timeline: parseResult.compiled.timeline,
      srt: parseResult.compiled.srt,
    });
  };

  const handleExportMp4 = async (mode: 'headless' | 'webgl') => {
    if (!parseResult?.compiled) return;
    if (parseResult.compiled.blockedByMissingAssets) {
      setError('Có asset bị thiếu chưa được map lại hoặc xác nhận. Vui lòng xử lý ở bảng Asset Resolution trước khi xuất.');
      return;
    }

    setIsExporting(true);
    setError(null);
    setExportProgress(
      mode === 'webgl'
        ? 'Đang nạp dự án lên sân khấu 2.5D và chụp khung hình WebGL2...'
        : 'Đang kết xuất video MP4 2.5D bằng FFmpeg trên máy chủ...',
    );

    try {
      let frameDataUrls: string[] | undefined;
      let renderFps = 15;
      let width = parseResult.compiled.timeline.aspectRatio === '9:16' ? 540 : 960;
      let height = parseResult.compiled.timeline.aspectRatio === '9:16' ? 960 : 540;

      if (mode === 'webgl' && captureWebglFrames) {
        handleLoadIntoStage();
        await new Promise((r) => setTimeout(r, 250));
        const captured = await captureWebglFrames(parseResult.compiled.timeline, (pct) => {
          setExportProgress(`Đang chụp khung hình WebGL2 (${pct}%)...`);
        });
        if (captured && captured.frameDataUrls.length > 0) {
          frameDataUrls = captured.frameDataUrls;
          renderFps = captured.fps;
          width = captured.width;
          height = captured.height;
          setExportProgress(`Đang mã hóa ${frameDataUrls.length} khung hình WebGL2 sang H.264 MP4...`);
        }
      }

      const res = await fetch('/api/render/mp4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId:
            parseResult.compiled.script.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .slice(0, 40) || 'blueprint-video',
          mode: frameDataUrls ? 'frames' : 'headless',
          script: parseResult.compiled.script,
          characters: parseResult.compiled.characters,
          frameDataUrls,
          fps: renderFps,
          width,
          height,
          audioSourcePath: useReferenceAudio ? referenceAudioPath : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Xuất MP4 thất bại.');
      setExportedVideo({ mp4Path: data.mp4Path, mp4Url: data.mp4Url });
      onExportedMp4(data.mp4Path, data.mp4Url);
      setExportProgress(`Hoàn tất xuất MP4 (${Number(data.durationSec || 0).toFixed(1)}s) -> ${data.mp4Path}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setExportProgress('');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
      {/* Left: Video Blueprint (.md) Editor */}
      <div className="lg:col-span-6 border-r border-white/[0.08] p-5 flex flex-col gap-4 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold text-slate-50">Workflow B — Forward Rendering từ Blueprint (.md)</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Nhập hoặc chỉnh sửa file <span className="font-mono text-amber-300">studio2d-blueprint/1.0</span> để dựng
              lại video hoàn toàn deterministic (không phụ thuộc AI lúc render).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadDefaultBlueprint()}
              className="px-2.5 py-1.5 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-200 text-xs font-medium cursor-pointer"
            >
              Nạp mẫu Electricity
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".md,.txt"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const txt = await f.text();
                onBlueprintMarkdownChange(txt);
                await runParseAndCompile(txt, {}, false);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Mở .md</span>
            </button>
          </div>
        </div>

        <textarea
          value={blueprintMarkdown}
          onChange={(e) => onBlueprintMarkdownChange(e.target.value)}
          spellCheck={false}
          className="flex-1 min-h-[380px] w-full rounded-xl bg-[#0D1018] border border-white/[0.1] p-4 text-xs font-mono leading-relaxed text-slate-100 focus:outline-none focus:border-amber-400 resize-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isParsing}
              onClick={() => void runParseAndCompile(blueprintMarkdown, assetOverrides, confirmMissing)}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isParsing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileCode2 className="w-3.5 h-3.5" />}
              <span>{isParsing ? 'Đang kiểm định...' : 'Parse, Validate & Compile'}</span>
            </button>
            <button
              type="button"
              disabled={!parseResult?.compiled}
              onClick={handleLoadIntoStage}
              className="px-3.5 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-100 font-medium text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Play className="w-3.5 h-3.5 text-amber-400" />
              <span>Mở trên Sân khấu 2.5D</span>
            </button>
          </div>
          <span className="text-xs font-mono text-slate-400">{blueprintMarkdown.split('\n').length} dòng</span>
        </div>
      </div>

      {/* Right: Validation Diagnostics, Asset Resolution Table & MP4 Export */}
      <div className="lg:col-span-6 p-5 overflow-y-auto flex flex-col gap-5 bg-[#0B0E15]">
        {error && (
          <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
            <XCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Schema Validation Panel */}
        <section className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">1. Kiểm định Schema & Timeline Integrity</h2>
            {parseResult && (
              <span
                className={`text-xs font-mono font-medium ${
                  parseResult.valid ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {parseResult.valid ? 'Hợp lệ' : 'Có lỗi Schema'}
              </span>
            )}
          </div>

          {parseResult ? (
            parseResult.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Không có lỗi cấu trúc. Biên dịch sẵn sàng {parseResult.compiled?.timeline.shots.length ?? 0} cảnh ·{' '}
                  {((parseResult.compiled?.timeline.totalDurationMs ?? 0) / 1000).toFixed(2)}s · Critic Gate{' '}
                  {parseResult.compiled?.critic.score ?? 0}/100.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-44 overflow-y-auto">
                {parseResult.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                      issue.severity === 'error'
                        ? 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                        : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                    }`}
                  >
                    {issue.severity === 'error' ? (
                      <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                    )}
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono font-semibold">
                        {issue.code} ({issue.path})
                      </span>
                      <span>{issue.message}</span>
                      {issue.suggestion && <span className="text-slate-300">Gợi ý: {issue.suggestion}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <p className="text-xs text-slate-400">Nhấn “Parse, Validate & Compile” để kiểm tra blueprint.</p>
          )}
        </section>

        {/* 2. Asset Resolution Panel (Explicit Missing Asset Policy — No Silent Bad Substitution) */}
        {parseResult?.assetResolution && (
          <section className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">2. Asset Resolution (Không tự thay thế âm thầm)</h2>
              <span className="text-xs font-mono tabular-nums text-slate-300">
                {parseResult.assetResolution.resolvedCount}/{parseResult.assetResolution.entries.length} khớp ·{' '}
                {parseResult.assetResolution.missingCount} thiếu
              </span>
            </div>

            {parseResult.assetResolution.missingCount > 0 && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex flex-col gap-2">
                <p>
                  Phát hiện {parseResult.assetResolution.missingCount} asset chưa có sẵn. Bạn có thể ánh xạ thủ công
                  sang asset procedural bên dưới hoặc xác nhận render với placeholder rõ ràng.
                </p>
                <label className="flex items-center gap-2 cursor-pointer text-slate-100">
                  <input
                    type="checkbox"
                    checked={confirmMissing}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setConfirmMissing(next);
                      void runParseAndCompile(blueprintMarkdown, assetOverrides, next);
                    }}
                    className="accent-amber-500"
                  />
                  <span>Tôi xác nhận tiếp tục biên dịch khi còn asset thiếu</span>
                </label>
              </div>
            )}

            <div className="max-h-52 overflow-y-auto divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
              {parseResult.assetResolution.entries.map((item) => (
                <div key={item.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-col min-w-0">
                    <span className="font-mono text-slate-100">
                      {item.id} <span className="text-slate-500">({item.kind})</span>
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {item.declaredSource} → {item.resolvedSource ?? 'MISSING'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-[11px] ${
                        item.status === 'missing' ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.status === 'missing' && item.suggestedAlternatives.length > 0 && (
                      <select
                        aria-label={`Map asset ${item.id}`}
                        value={assetOverrides[item.id] ?? ''}
                        onChange={(e) => {
                          const next = { ...assetOverrides, [item.id]: e.target.value };
                          setAssetOverrides(next);
                          void runParseAndCompile(blueprintMarkdown, next, confirmMissing);
                        }}
                        className="bg-[#141822] text-slate-200 border border-amber-400/40 rounded px-2 py-1 text-[11px]"
                      >
                        <option value="">Chọn asset thay thế...</option>
                        {item.suggestedAlternatives.map((ch) => (
                          <option key={ch} value={ch}>
                            {ch}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Deterministic MP4 Export */}
        {parseResult?.compiled && (
          <section className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">3. Xuất Video Tái Tạo (.MP4)</h2>
              <span className="text-xs font-mono text-slate-400">
                {parseResult.compiled.timeline.aspectRatio} · {parseResult.compiled.timeline.fps}fps
              </span>
            </div>

            {referenceAudioPath && (
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useReferenceAudio}
                  onChange={(e) => setUseReferenceAudio(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>Ghép âm thanh từ video tham chiếu ({referenceAudioPath.split('/').pop()})</span>
              </label>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isExporting || parseResult.compiled.blockedByMissingAssets}
                onClick={() => void handleExportMp4('headless')}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {isExporting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
                <span>Xuất MP4 Server (Nhanh, Deterministic)</span>
              </button>
              {captureWebglFrames && (
                <button
                  type="button"
                  disabled={isExporting || parseResult.compiled.blockedByMissingAssets}
                  onClick={() => void handleExportMp4('webgl')}
                  className="px-3.5 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-100 font-medium text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Film className="w-3.5 h-3.5 text-amber-400" />
                  <span>Xuất MP4 từ WebGL2 3D</span>
                </button>
              )}
            </div>

            {exportProgress && <p className="text-xs font-mono text-amber-300">{exportProgress}</p>}

            {exportedVideo && (
              <div className="flex flex-col gap-2 pt-2 border-t border-white/[0.06]">
                <video
                  key={exportedVideo.mp4Url}
                  src={exportedVideo.mp4Url}
                  controls
                  className="w-full max-h-64 rounded-lg bg-black border border-white/[0.1]"
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-400 truncate">{exportedVideo.mp4Path}</span>
                  <a
                    href={`/api/download/video?path=${encodeURIComponent(exportedVideo.mp4Path)}`}
                    download="reconstructed-video.mp4"
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải MP4 về máy</span>
                  </a>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
