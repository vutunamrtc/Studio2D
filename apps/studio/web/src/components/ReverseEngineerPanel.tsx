import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  Layers,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Save,
} from 'lucide-react';
import type { VideoBlueprint } from '../../../../../packages/blueprint/browser.js';

interface VideoOption {
  label: string;
  path: string;
  url: string;
  sizeBytes: number;
}

interface ReverseFrameItem {
  index: number;
  timestampSec: number;
  reason: string;
  motionScore: number;
  brightness: number;
  imageUrl: string;
}

interface ReverseAnalysisResponse {
  ok: boolean;
  metadata: {
    fileName: string;
    durationSec: number;
    width: number;
    height: number;
    aspectRatio: string;
    fps: number;
    videoCodec: string;
    bitrateKbps: number | null;
    audio: {
      present: boolean;
      codec: string | null;
      sampleRate: number | null;
      channels: number | null;
    };
  };
  audio: {
    hasAudio: boolean;
    meanVolumeDb: number | null;
    maxVolumeDb: number | null;
    segments: Array<{
      id: string;
      kind: string;
      startSec: number;
      endSec: number;
      rms: number;
    }>;
  };
  extraction: {
    frameCount: number;
    duplicatesSkipped: number;
    sceneCutTimes: number[];
    contactSheetUrl: string | null;
    frames: ReverseFrameItem[];
  };
  blueprint: VideoBlueprint;
  blueprintMarkdown: string;
  analysisReportMarkdown: string;
  warnings: string[];
}

export interface ReverseEngineerPanelProps {
  onSendBlueprintToForward: (blueprintMarkdown: string, referenceVideoPath: string) => void;
}

const LAYOUT_OPTIONS = [
  'diorama-room',
  'palace-hall',
  'flyout-world',
  'power-street',
  'living-room',
  'kitchen-room',
  'royal-bedroom',
  'dresser-closeup',
  'split-compare',
  'infographic-stage',
] as const;

const CAMERA_OPTIONS = [
  'static',
  'push-in',
  'pull-out',
  'pan-left',
  'pan-right',
  'orbit',
  'shake',
  'flyout',
  'crane-out',
  'zoom-to-prop',
  'dolly-up',
  'track-target',
] as const;

export const ReverseEngineerPanel: React.FC<ReverseEngineerPanelProps> = ({
  onSendBlueprintToForward,
}) => {
  const [samples, setSamples] = useState<VideoOption[]>([]);
  const [selectedVideoPath, setSelectedVideoPath] = useState<string>(
    'public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4',
  );
  const [intervalSec, setIntervalSec] = useState<number>(3.0);
  const [sceneSensitivity, setSceneSensitivity] = useState<number>(0.62);
  const [maxFrames, setMaxFrames] = useState<number>(28);
  const [enableAudioAnalysis, setEnableAudioAnalysis] = useState<boolean>(true);
  const [enableMotionAnalysis, setEnableMotionAnalysis] = useState<boolean>(true);
  const [styleProfile, setStyleProfile] = useState<'auto' | 'electricity-diorama' | 'generic-25d'>('auto');

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSavingEdits, setIsSavingEdits] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('Chọn video mẫu hoặc tải lên video tham chiếu để phân tích.');
  const [result, setResult] = useState<ReverseAnalysisResponse | null>(null);
  const [editableBlueprint, setEditableBlueprint] = useState<VideoBlueprint | null>(null);
  const [subView, setSubView] = useState<'scenes' | 'frames' | 'blueprint'>('scenes');

  const uploadRef = useRef<HTMLInputElement | null>(null);

  const loadSamples = async () => {
    try {
      const r = await fetch('/api/reverse/samples');
      const d = (await r.json()) as { referenceVideos?: VideoOption[] };
      const list = d.referenceVideos ?? [];
      setSamples(list);
      if (list.length > 0 && !list.some((item) => item.path === selectedVideoPath)) {
        setSelectedVideoPath(list[0]!.path);
      }
    } catch {
      // Ignore transient error
    }
  };

  useEffect(() => {
    void loadSamples();
  }, []);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    setError(null);
    setStatusMsg(`Đang tải lên ${file.name}...`);
    try {
      const form = new FormData();
      form.append('video', file);
      const res = await fetch('/api/reverse/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Tải lên thất bại.');
      await loadSamples();
      setSelectedVideoPath(data.file.path);
      setStatusMsg(`Đã tải lên ${file.name}. Sẵn sàng chạy Reverse Engineering.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsUploading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedVideoPath) return;
    setIsAnalyzing(true);
    setError(null);
    setStatusMsg('Đang chạy FFprobe metadata, Adaptive Frame Sampling, Audio RMS và sinh Video Blueprint...');
    try {
      const res = await fetch('/api/reverse/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoPath: selectedVideoPath,
          config: {
            intervalSec,
            sceneSensitivity,
            maxFrames,
            enableAudioAnalysis,
            enableMotionAnalysis,
            styleProfile,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Phân tích video thất bại.');
      setResult(data as ReverseAnalysisResponse);
      setEditableBlueprint(data.blueprint as VideoBlueprint);
      setStatusMsg(
        `Phân tích xong ${data.metadata.fileName} (${data.metadata.durationSec.toFixed(2)}s · ${data.blueprint.scenes.length} cảnh · ${data.extraction.frameCount} frames).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveBreakdownEdits = async () => {
    if (!editableBlueprint) return;
    setIsSavingEdits(true);
    setError(null);
    try {
      const res = await fetch('/api/reverse/update-breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blueprint: editableBlueprint }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Không lưu được chỉnh sửa.');
      setResult((prev) =>
        prev ? { ...prev, blueprint: data.blueprint, blueprintMarkdown: data.blueprintMarkdown } : prev,
      );
      setStatusMsg('Đã cập nhật Scene Breakdown và đồng bộ lại video-blueprint.md.');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSavingEdits(false);
    }
  };

  const downloadText = (text: string, filename: string, mime = 'text/markdown;charset=utf-8') => {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedOption = samples.find((s) => s.path === selectedVideoPath);

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
      {/* Left column: Reference video picker, preview & analysis config */}
      <div className="lg:col-span-4 border-r border-white/[0.08] p-5 overflow-y-auto flex flex-col gap-5 bg-[#0B0E15]">
        <div>
          <h1 className="text-base font-semibold text-slate-50">Workflow A — Reverse Engineering</h1>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Phân tích ngược video tham chiếu bằng FFprobe/FFmpeg (adaptive frame sampling + scene cuts + audio RMS) để
            sinh chuẩn <span className="font-mono text-amber-300">video-blueprint.md</span>.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-300">Video tham chiếu</label>
          <div className="flex items-center gap-2">
            <select
              aria-label="Chọn video tham chiếu"
              value={selectedVideoPath}
              onChange={(e) => setSelectedVideoPath(e.target.value)}
              className="flex-1 min-w-0 bg-[#141822] text-slate-100 border border-white/[0.1] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
            >
              {samples.map((s) => (
                <option key={s.path} value={s.path}>
                  {s.label} ({(s.sizeBytes / (1024 * 1024)).toFixed(1)} MB)
                </option>
              ))}
            </select>
            <input
              ref={uploadRef}
              type="file"
              accept=".mp4,.mov,.webm,.avi,.mkv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
              }}
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => uploadRef.current?.click()}
              className="px-3 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'Đang tải...' : 'Tải video'}</span>
            </button>
          </div>
        </div>

        {selectedOption && (
          <div className="rounded-xl overflow-hidden border border-white/[0.1] bg-black">
            <video
              key={selectedOption.url}
              src={selectedOption.url}
              controls
              className="w-full max-h-60 object-contain bg-black"
            />
          </div>
        )}

        {/* Analysis Configuration */}
        <div className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span>Cấu hình phân tích Adaptive Sampling</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1 text-slate-400">
              <span>Khoảng trích frame (giây)</span>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="15"
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value) || 3)}
                className="bg-[#141822] text-slate-100 border border-white/[0.1] rounded-md px-2.5 py-1.5 font-mono"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-400">
              <span>Độ nhạy Scene Cut</span>
              <input
                type="number"
                step="0.05"
                min="0.1"
                max="0.95"
                value={sceneSensitivity}
                onChange={(e) => setSceneSensitivity(Number(e.target.value) || 0.62)}
                className="bg-[#141822] text-slate-100 border border-white/[0.1] rounded-md px-2.5 py-1.5 font-mono"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-400">
              <span>Số frame tối đa</span>
              <input
                type="number"
                min="8"
                max="96"
                value={maxFrames}
                onChange={(e) => setMaxFrames(Number(e.target.value) || 28)}
                className="bg-[#141822] text-slate-100 border border-white/[0.1] rounded-md px-2.5 py-1.5 font-mono"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-400">
              <span>Hồ sơ phong cách</span>
              <select
                value={styleProfile}
                onChange={(e) =>
                  setStyleProfile(e.target.value as 'auto' | 'electricity-diorama' | 'generic-25d')
                }
                className="bg-[#141822] text-slate-100 border border-white/[0.1] rounded-md px-2 py-1.5"
              >
                <option value="auto">Tự động nhận diện</option>
                <option value="electricity-diorama">2.5D Diorama Cutout</option>
                <option value="generic-25d">Generic 2.5D</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-300 pt-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={enableAudioAnalysis}
                onChange={(e) => setEnableAudioAnalysis(e.target.checked)}
                className="accent-amber-500"
              />
              <span>Phân tích Audio RMS</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={enableMotionAnalysis}
                onChange={(e) => setEnableMotionAnalysis(e.target.checked)}
                className="accent-amber-500"
              />
              <span>Phân tích Motion</span>
            </label>
          </div>

          <button
            type="button"
            disabled={isAnalyzing || !selectedVideoPath}
            onClick={() => void handleAnalyze()}
            className="mt-1 w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isAnalyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>{isAnalyzing ? 'Đang phân tích video...' : 'Chạy Reverse Engineering'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <p className="text-xs text-slate-400 leading-relaxed">{statusMsg}</p>
      </div>

      {/* Right column: Analysis Metadata, Editable Scene Breakdown, Frames & Blueprint Output */}
      <div className="lg:col-span-8 p-6 overflow-y-auto flex flex-col gap-5">
        {!result || !editableBlueprint ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 p-12 border border-dashed border-white/[0.1] rounded-xl">
            <Film className="w-7 h-7 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-200">Chưa có kết quả phân tích ngược</h2>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              Nhấn “Chạy Reverse Engineering” với video mẫu{' '}
              <span className="font-mono text-slate-300">How_You_Invented_Electricity_4cd85ad4.mp4</span> hoặc tải lên
              video của bạn để trích xuất metadata, khung hình đại diện, Scene Breakdown và sinh file{' '}
              <span className="font-mono text-amber-300">video-blueprint.md</span>.
            </p>
          </div>
        ) : (
          <>
            {/* Summary Metrics Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-slate-50">{editableBlueprint.metadata.title}</h2>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-400">
                  <span className="text-slate-200">
                    {result.metadata.width}×{result.metadata.height} ({result.metadata.aspectRatio})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{result.metadata.fps.toFixed(0)} fps</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.metadata.durationSec.toFixed(2)}s</span>
                  <span aria-hidden="true">·</span>
                  <span>{editableBlueprint.scenes.length} cảnh</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.extraction.frameCount} frames</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.audio.segments.length} đoạn audio</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadText(result.blueprintMarkdown, 'video-blueprint.md')}
                  className="px-3 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải Blueprint .md</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadText(
                      JSON.stringify(editableBlueprint.scenes, null, 2),
                      'scene-breakdown.json',
                      'application/json',
                    )
                  }
                  className="px-3 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Tải Breakdown JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSendBlueprintToForward(result.blueprintMarkdown, selectedVideoPath)}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Đẩy sang Forward Studio</span>
                </button>
              </div>
            </div>

            {result.warnings.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex flex-col gap-1">
                {result.warnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Sub-view Switcher */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-5 border-b border-white/[0.08] text-xs font-medium">
                {[
                  { id: 'scenes' as const, label: `Review Scene Breakdown (${editableBlueprint.scenes.length})` },
                  { id: 'frames' as const, label: `Khung hình & Contact Sheet (${result.extraction.frameCount})` },
                  { id: 'blueprint' as const, label: 'Xem video-blueprint.md' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubView(tab.id)}
                    className={`pb-2 border-b-2 cursor-pointer transition-colors ${
                      subView === tab.id
                        ? 'text-amber-400 border-amber-400'
                        : 'text-slate-400 border-transparent hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {subView === 'scenes' && (
                <button
                  type="button"
                  disabled={isSavingEdits}
                  onClick={() => void handleSaveBreakdownEdits()}
                  className="px-3 py-1.5 rounded-lg bg-[#161B26] border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingEdits ? 'Đang lưu...' : 'Lưu chỉnh sửa vào Blueprint'}</span>
                </button>
              )}
            </div>

            {subView === 'scenes' && (
              <div className="flex flex-col gap-3">
                {editableBlueprint.scenes.map((sc, idx) => {
                  const firstSubIdx = editableBlueprint.subtitles.findIndex((s) => s.sceneId === sc.id);
                  const firstSub = firstSubIdx >= 0 ? editableBlueprint.subtitles[firstSubIdx] : null;
                  const animCount = editableBlueprint.animations.filter((a) => a.sceneId === sc.id).length;

                  return (
                    <div
                      key={sc.id}
                      className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="font-mono text-xs font-semibold text-amber-400 shrink-0">{sc.id}</span>
                          <input
                            type="text"
                            value={sc.title}
                            onChange={(e) => {
                              const nextScenes = [...editableBlueprint.scenes];
                              nextScenes[idx] = { ...sc, title: e.target.value };
                              setEditableBlueprint({ ...editableBlueprint, scenes: nextScenes });
                            }}
                            className="flex-1 min-w-0 bg-[#141822] border border-white/[0.08] rounded-md px-2.5 py-1 text-xs font-medium text-slate-100 focus:outline-none focus:border-amber-400"
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                          {sc.startSec.toFixed(1)}s – {sc.endSec.toFixed(1)}s ({sc.durationSec.toFixed(1)}s)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <label className="flex flex-col gap-1 text-slate-400">
                          <span>Layout 2.5D</span>
                          <select
                            value={sc.layout}
                            onChange={(e) => {
                              const nextScenes = [...editableBlueprint.scenes];
                              nextScenes[idx] = {
                                ...sc,
                                layout: e.target.value as typeof sc.layout,
                              };
                              setEditableBlueprint({ ...editableBlueprint, scenes: nextScenes });
                            }}
                            className="bg-[#141822] text-slate-200 border border-white/[0.08] rounded-md px-2 py-1.5"
                          >
                            {LAYOUT_OPTIONS.map((lo) => (
                              <option key={lo} value={lo}>
                                {lo}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="flex flex-col gap-1 text-slate-400">
                          <span>Camera Preset</span>
                          <select
                            value={sc.camera.preset}
                            onChange={(e) => {
                              const nextScenes = [...editableBlueprint.scenes];
                              nextScenes[idx] = {
                                ...sc,
                                camera: {
                                  ...sc.camera,
                                  preset: e.target.value as typeof sc.camera.preset,
                                },
                              };
                              setEditableBlueprint({ ...editableBlueprint, scenes: nextScenes });
                            }}
                            className="bg-[#141822] text-slate-200 border border-white/[0.08] rounded-md px-2 py-1.5"
                          >
                            {CAMERA_OPTIONS.map((cm) => (
                              <option key={cm} value={cm}>
                                {cm}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="flex flex-col gap-1 text-slate-400">
                          <span>Thành phần cảnh</span>
                          <div className="bg-[#141822] border border-white/[0.06] rounded-md px-2.5 py-1.5 font-mono text-slate-300 truncate">
                            {sc.characters.length} NV · {sc.objects.length} props · {sc.vfx.length} VFX · {animCount}{' '}
                            tracks
                          </div>
                        </div>
                      </div>

                      {firstSub && (
                        <div className="flex flex-col gap-1 text-xs">
                          <span className="text-slate-400">Lời thoại / Phụ đề chính</span>
                          <input
                            type="text"
                            value={firstSub.text}
                            onChange={(e) => {
                              const nextSubs = [...editableBlueprint.subtitles];
                              nextSubs[firstSubIdx] = { ...firstSub, text: e.target.value };
                              setEditableBlueprint({ ...editableBlueprint, subtitles: nextSubs });
                            }}
                            className="bg-[#141822] border border-white/[0.08] rounded-md px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {subView === 'frames' && (
              <div className="flex flex-col gap-5">
                {result.extraction.contactSheetUrl && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">Contact Sheet (Adaptive Sampling)</span>
                      <a
                        href={result.extraction.contactSheetUrl}
                        download="contact-sheet.jpg"
                        className="text-amber-400 hover:underline flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải contact-sheet.jpg</span>
                      </a>
                    </div>
                    <img
                      src={result.extraction.contactSheetUrl}
                      alt="Reference video contact sheet"
                      className="w-full rounded-xl border border-white/[0.1] bg-black"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {result.extraction.frames.map((fr) => (
                    <div
                      key={fr.index}
                      className="rounded-lg overflow-hidden border border-white/[0.08] bg-[#0F131C] flex flex-col"
                    >
                      <img
                        src={fr.imageUrl}
                        alt={`Frame ${fr.index} at ${fr.timestampSec}s`}
                        className="w-full aspect-[9/16] max-h-48 object-contain bg-black"
                      />
                      <div className="p-2 text-[11px] font-mono tabular-nums text-slate-300 flex items-center justify-between border-t border-white/[0.06]">
                        <span>{fr.timestampSec.toFixed(1)}s</span>
                        <span className="text-slate-400 truncate max-w-[90px]">{fr.reason}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {subView === 'blueprint' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Chuẩn hóa theo studio2d-blueprint/1.0 (10 phần A–J)
                  </span>
                  <span className="font-mono">{result.blueprintMarkdown.length.toLocaleString()} ký tự</span>
                </div>
                <pre className="p-4 rounded-xl bg-[#0D1018] border border-white/[0.08] text-xs font-mono text-slate-200 overflow-auto max-h-[540px] leading-relaxed whitespace-pre-wrap">
                  {result.blueprintMarkdown}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
