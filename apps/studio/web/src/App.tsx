import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  Film,
  Grid2x2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
  Mic,
  Eye,
} from 'lucide-react';
import {
  computeMusicDuckingVolume,
  getVisemeAtMs,
  THEME_PACK_LIST,
  type AspectRatio,
  type AudioLineMeta,
  type Character,
  type CriticReport,
  type Script,
  type Timeline,
} from '../../../../packages/core/index.js';
import { evaluateCriticGate } from '../../../../packages/critic/index.js';
import {
  Studio25DComposition,
  type ContactSheetShotStill,
  type Studio25DCompositionHandle,
} from '../../../remotion-studio/src/compositions/Studio25DComposition.js';
import { StudioAudioDuckingPlayer } from './audioDucking.js';
import { SAMPLE_SCRIPTS } from './sampleScripts.js';
import { ReverseEngineerPanel } from './components/ReverseEngineerPanel.js';
import { BlueprintForwardPanel } from './components/BlueprintForwardPanel.js';
import { ComparisonQaPanel } from './components/ComparisonQaPanel.js';

type ActiveTab = 'stage' | 'reverse' | 'blueprint' | 'qa' | 'legacy';
type LegacySubTab = 'script' | 'contact-sheet' | 'timeline';
type EngineMode = '2.5d' | '2d';

interface CompiledBundle {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  srt: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('stage');
  const [legacySubTab, setLegacySubTab] = useState<LegacySubTab>('script');
  const [markdown, setMarkdown] = useState<string>(SAMPLE_SCRIPTS[0]!.markdown);
  const [blueprintMarkdown, setBlueprintMarkdown] = useState<string>('');
  const [activeReferencePath, setActiveReferencePath] = useState<string>(
    'public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4',
  );
  const [lastRenderedMp4Path, setLastRenderedMp4Path] = useState<string>('analysis/reconstructed-video.mp4');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [themeId, setThemeId] = useState<string>('warm-diorama');
  const [engineMode, setEngineMode] = useState<EngineMode>('2.5d');
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);

  const [bundle, setBundle] = useState<CompiledBundle | null>(null);
  const [audioMap, setAudioMap] = useState<Record<string, AudioLineMeta>>({});
  const [legacyHtml, setLegacyHtml] = useState<string>('');
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('Đang nạp Video Blueprint Studio 2.5D...');
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [webglHealthy, setWebglHealthy] = useState<boolean>(true);
  const [ttsStatus, setTtsStatus] = useState<string>('checking');

  const [contactStills, setContactStills] = useState<ContactSheetShotStill[]>([]);
  const [contactSheetUrl, setContactSheetUrl] = useState<string | null>(null);
  const [isCapturingSheet, setIsCapturingSheet] = useState<boolean>(false);

  const compRef = useRef<Studio25DCompositionHandle | null>(null);
  const legacyIframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioPlayerRef = useRef<StudioAudioDuckingPlayer | null>(null);
  const frameRef = useRef<number>(0);
  frameRef.current = currentFrame;

  // Initialize procedural Web Audio ducking player
  useEffect(() => {
    const player = new StudioAudioDuckingPlayer();
    audioPlayerRef.current = player;
    return () => {
      player.dispose();
      audioPlayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioPlayerRef.current?.setEnabled(musicEnabled);
    if (musicEnabled && playing) {
      audioPlayerRef.current?.setPlaying(true);
    }
  }, [musicEnabled, playing]);

  // Check health once on mount
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { ttsStatus?: string }) => setTtsStatus(d.ttsStatus ?? 'offline'))
      .catch(() => setTtsStatus('offline'));
  }, []);

  // Keyboard shortcuts: Space play/pause, H toggle bottom dock, Left/Right frame step
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((c) => !c);
      } else if (e.code === 'ArrowRight') {
        setPlaying(false);
        setCurrentFrame((f) => Math.min((bundle?.timeline.totalFrames ?? 1) - 1, f + 1));
      } else if (e.code === 'ArrowLeft') {
        setPlaying(false);
        setCurrentFrame((f) => Math.max(0, f - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bundle]);

  const compileScript = useCallback(
    async (mdText: string, aspectOverride?: AspectRatio, themeOverride?: string) => {
      setIsCompiling(true);
      setStatusMessage('Đang biên dịch kịch bản .md sang hợp đồng Studio 2.5D...');
      try {
        const res = await fetch('/api/compile-md', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            markdown: mdText,
            aspectRatio: aspectOverride,
            theme: themeOverride,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setStatusMessage(`Lỗi biên dịch: ${data.error ?? 'Không xác định'}`);
          return;
        }
        setBundle(data as CompiledBundle);
        setAspectRatio(data.script.aspectRatio as AspectRatio);
        setThemeId(data.script.theme as string);
        setAudioMap({});
        setCurrentFrame(0);
        setPlaying(false);
        setContactStills([]);
        setContactSheetUrl(null);
        setStatusMessage(
          `Đã biên dịch ${data.timeline.shots.length} cảnh · ${data.timeline.width}×${data.timeline.height} · ${(data.timeline.totalDurationMs / 1000).toFixed(1)}s (${data.timeline.totalFrames} frames)`,
        );
      } catch (err) {
        setStatusMessage(`Lỗi kết nối máy chủ: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        setIsCompiling(false);
      }
    },
    [],
  );

  // Initial load: load the 11-scene Electricity Video Blueprint first (fallback to sample script)
  useEffect(() => {
    fetch('/api/blueprint/default')
      .then((r) => r.json())
      .then((d: { markdown?: string }) => {
        if (d.markdown) {
          setBlueprintMarkdown(d.markdown);
          return compileScript(d.markdown);
        }
        return compileScript(SAMPLE_SCRIPTS[0]!.markdown);
      })
      .catch(() => {
        void compileScript(SAMPLE_SCRIPTS[0]!.markdown);
      });
  }, [compileScript]);

  const captureWebglFrames = useCallback(
    async (
      targetTimeline: Timeline,
      onProgress: (pct: number) => void,
    ): Promise<{ frameDataUrls: string[]; fps: number; width: number; height: number } | null> => {
      const comp = compRef.current;
      if (!comp) return null;
      setPlaying(false);
      const exportFps = 10;
      const totalSec = Math.max(1, targetTimeline.totalDurationMs / 1000);
      const count = Math.max(10, Math.min(720, Math.round(totalSec * exportFps)));
      const w = targetTimeline.aspectRatio === '9:16' ? 540 : targetTimeline.aspectRatio === '1:1' ? 540 : 960;
      const h = targetTimeline.aspectRatio === '9:16' ? 960 : targetTimeline.aspectRatio === '1:1' ? 540 : 540;
      const urls: string[] = [];

      for (let i = 0; i < count; i += 1) {
        const ratio = i / Math.max(1, count - 1);
        const frameIdx = Math.min(targetTimeline.totalFrames - 1, Math.round(ratio * (targetTimeline.totalFrames - 1)));
        const dataUrl = await comp.captureCompositeFrameAt(frameIdx, w, h);
        if (dataUrl) urls.push(dataUrl);
        if (i % 10 === 0 || i === count - 1) {
          onProgress(Math.round(((i + 1) / count) * 100));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      return { frameDataUrls: urls, fps: exportFps, width: w, height: h };
    },
    [],
  );

  // Fetch Legacy 2D HTML only when user switches to 2D Legacy mode
  useEffect(() => {
    if (engineMode !== '2d' || !bundle) return;
    const ms = Math.round((frameRef.current * 1000) / Math.max(1, bundle.timeline.fps));
    fetch('/api/preview-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        script: bundle.script,
        characters: bundle.characters,
        audioMap,
        initialMs: ms,
      }),
    })
      .then((r) => r.text())
      .then((html) => setLegacyHtml(html))
      .catch(() => {});
  }, [engineMode, bundle, audioMap]);

  // Sync Legacy 2D iframe scrubber
  useEffect(() => {
    if (engineMode !== '2d' || !bundle) return;
    const ms = Math.round((currentFrame * 1000) / Math.max(1, bundle.timeline.fps));
    const win = legacyIframeRef.current?.contentWindow as (Window & { __SEEK_MS__?: (t: number) => void }) | null;
    if (win && typeof win.__SEEK_MS__ === 'function') {
      win.__SEEK_MS__(ms);
    }
  }, [engineMode, bundle, currentFrame]);

  // Deterministic Playback Loop (30fps clock synced with Web Audio auto-ducking)
  useEffect(() => {
    if (!playing || !bundle) {
      audioPlayerRef.current?.setPlaying(false);
      return;
    }
    audioPlayerRef.current?.setPlaying(true);
    let rafId = 0;
    let lastTs = performance.now();
    let accumMs = (frameRef.current * 1000) / bundle.timeline.fps;
    const totalMs = bundle.timeline.totalDurationMs;

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastTs);
      lastTs = now;
      accumMs += dt;
      if (accumMs >= totalMs) accumMs = 0;

      const nextFrame = Math.min(bundle.timeline.totalFrames - 1, Math.floor((accumMs * bundle.timeline.fps) / 1000));
      setCurrentFrame(nextFrame);
      audioPlayerRef.current?.updateDucking(bundle.timeline, accumMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      audioPlayerRef.current?.setPlaying(false);
    };
  }, [playing, bundle]);

  const activeShot = useMemo(() => {
    if (!bundle) return null;
    return (
      bundle.timeline.shots.find((s) => currentFrame >= s.startFrame && currentFrame < s.endFrame) ??
      bundle.timeline.shots[bundle.timeline.shots.length - 1] ??
      null
    );
  }, [bundle, currentFrame]);

  const currentMs = bundle ? Math.round((currentFrame * 1000) / Math.max(1, bundle.timeline.fps)) : 0;

  const activeLine = useMemo(() => {
    if (!activeShot) return null;
    return activeShot.lines.find((l) => currentMs >= l.startMs && currentMs < l.endMs) ?? null;
  }, [activeShot, currentMs]);

  const activeViseme = activeLine ? getVisemeAtMs(activeLine.words, currentMs) : 'REST';
  const duckingLevel = bundle ? computeMusicDuckingVolume(bundle.timeline, currentMs, 0.45, 0.15) : 0.45;

  const criticReport: CriticReport | null = useMemo(() => {
    if (!bundle) return null;
    return evaluateCriticGate({
      script: { ...bundle.script, theme: themeId },
      characters: bundle.characters,
      timeline: { ...bundle.timeline, theme: themeId },
      audioMap,
      webglHealthy,
    });
  }, [bundle, themeId, audioMap, webglHealthy]);

  const handleSynthesizeTts = async () => {
    if (!bundle) return;
    setIsSynthesizing(true);
    setStatusMessage('Đang tổng hợp giọng đọc VieNeu-TTS cục bộ...');
    try {
      const res = await fetch('/api/tts/synthesize-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: 'studio-25d',
          script: bundle.script,
          characters: bundle.characters,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage(`TTS cục bộ chưa sẵn sàng: ${data.error ?? 'Kiểm tra dịch vụ VieNeu-TTS.'}`);
        return;
      }
      setAudioMap(data.audioMap ?? {});
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              timeline: data.timeline,
              srt: data.srt,
            }
          : prev,
      );
      setStatusMessage(`Đã đồng bộ giọng đọc local (${(data.timeline.totalDurationMs / 1000).toFixed(1)}s).`);
    } catch (err) {
      setStatusMessage(`Lỗi gọi TTS: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleCaptureContactSheet = async () => {
    if (!compRef.current) {
      setActiveTab('stage');
      setStatusMessage('Đang chuẩn bị sân khấu 2.5D để chụp Contact Sheet...');
      return;
    }
    setPlaying(false);
    setIsCapturingSheet(true);
    setStatusMessage('Đang chụp khung hình đại diện từng cảnh (Contact Sheet)...');
    try {
      const result = await compRef.current.captureContactSheet();
      setContactStills(result.stills);
      setContactSheetUrl(result.sheetDataUrl);
      setStatusMessage(`Đã tạo Contact Sheet gồm ${result.stills.length} cảnh.`);
    } finally {
      setIsCapturingSheet(false);
    }
  };

  const downloadTextFile = (content: string, filename: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadDataUrl = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  const stageAspectStyle = useMemo<React.CSSProperties>(() => {
    if (aspectRatio === '9:16') {
      return { aspectRatio: '9 / 16', height: 'min(74vh, 660px)', width: 'auto' };
    }
    if (aspectRatio === '1:1') {
      return { aspectRatio: '1 / 1', height: 'min(70vh, 600px)', width: 'auto' };
    }
    return { aspectRatio: '16 / 9', width: 'min(86vw, 960px)', maxHeight: '72vh' };
  }, [aspectRatio]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090B10] text-slate-100 overflow-hidden select-none">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="h-14 shrink-0 px-6 flex items-center justify-between gap-8 border-b border-white/[0.08] bg-[#0D1017]">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#stage"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('stage');
          }}
          className="text-base font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
        >
          Studio 2.5D
        </a>

        {/* Zone 2: 5 Single-line Text Nav Tabs */}
        <nav className="flex items-center gap-6 text-sm font-medium">
          {[
            { id: 'stage' as const, label: 'Sân khấu' },
            { id: 'reverse' as const, label: 'Reverse Video' },
            { id: 'blueprint' as const, label: 'Blueprint .md' },
            { id: 'qa' as const, label: 'So sánh QA' },
            { id: 'legacy' as const, label: 'Kịch bản & Gate' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeTab === tab.id
                  ? 'text-amber-400 border-amber-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {activeTab === 'legacy' ? (
            <button
              type="button"
              disabled={isCompiling}
              onClick={() => void compileScript(markdown, aspectRatio, themeId)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isCompiling ? 'Đang biên dịch...' : 'Biên dịch kịch bản'}
            </button>
          ) : (
            <a
              href={`/api/download/video?path=${encodeURIComponent(lastRenderedMp4Path)}`}
              download="reconstructed-video.mp4"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải video MP4</span>
            </a>
          )}
        </div>
      </header>

      {/* Main Workspace Canvas */}
      <main className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Persistent 2.5D Stage Layer (mounted on stage & contact-sheet so Contact Sheet capture always works seamlessly) */}
        <div
          className={`flex-1 min-h-0 flex flex-col items-center justify-center relative px-6 pt-4 pb-24 ${
            activeTab === 'stage' ? 'flex' : 'hidden'
          }`}
        >
          {/* Quiet Top-Left Unboxed Scene Metadata (Zero Pills) */}
          {bundle && activeShot && (
            <div className="absolute top-4 left-6 z-10 flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
              <span className="text-slate-200 font-semibold">{activeShot.id}</span>
              <span aria-hidden="true">·</span>
              <span>{activeShot.layout}</span>
              <span aria-hidden="true">·</span>
              <span>{activeShot.cameraRig?.preset ?? 'push-in'}</span>
              <span aria-hidden="true">·</span>
              <span>Khẩu hình {activeViseme}</span>
              <span aria-hidden="true">·</span>
              <span>Nhạc {Math.round(duckingLevel * 100)}%</span>
            </div>
          )}

          {/* Center Aspect-Locked Viewport */}
          <div
            style={stageAspectStyle}
            className="relative rounded-xl overflow-hidden border border-white/[0.12] bg-black shadow-2xl flex items-center justify-center"
          >
            {bundle ? (
              engineMode === '2.5d' ? (
                <Studio25DComposition
                  ref={compRef}
                  script={{ ...bundle.script, theme: themeId }}
                  characters={bundle.characters}
                  timeline={{ ...bundle.timeline, theme: themeId }}
                  currentFrame={currentFrame}
                  themeOverride={themeId}
                  showSafeZone={showSafeZone}
                  onWebglStatusChange={setWebglHealthy}
                />
              ) : (
                <div className="w-full h-full overflow-hidden relative bg-black">
                  <iframe
                    ref={legacyIframeRef}
                    title="Studio 2D Legacy Stage"
                    srcDoc={legacyHtml}
                    className="border-0 origin-top-left"
                    style={{
                      width: `${bundle.timeline.width}px`,
                      height: `${bundle.timeline.height}px`,
                      transform:
                        aspectRatio === '9:16'
                          ? 'scale(0.34)'
                          : aspectRatio === '1:1'
                            ? 'scale(0.54)'
                            : 'scale(0.49)',
                    }}
                  />
                </div>
              )
            ) : (
              <div className="text-sm text-slate-400 px-6 text-center">{statusMessage}</div>
            )}
          </div>

          {/* Unified Collapsible Bottom Transport & Director Dock (Zero backdrop-filter over WebGL) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(960px,95vw)] flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="px-3 py-1 text-[11px] font-medium text-slate-300 bg-[#121620] border border-b-0 border-white/[0.1] rounded-t-lg hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{dockCollapsed ? 'Mở bảng điều khiển (H)' : 'Thu gọn (H)'}</span>
            </button>

            {!dockCollapsed && bundle && (
              <div className="w-full bg-[#0F131C] border border-white/[0.1] rounded-xl px-4 py-3 flex flex-col gap-3 shadow-2xl">
                {/* Row 1: Transport & Shot Timeline Scrubber */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="Lùi 1 frame"
                      onClick={() => {
                        setPlaying(false);
                        setCurrentFrame((f) => Math.max(0, f - 1));
                      }}
                      className="p-2 rounded-lg bg-[#171C28] hover:bg-[#202738] text-slate-200 cursor-pointer"
                    >
                      <SkipBack className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={playing ? 'Tạm dừng' : 'Phát'}
                      onClick={() => setPlaying((p) => !p)}
                      className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{playing ? 'Tạm dừng' : 'Phát'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Tiến 1 frame"
                      onClick={() => {
                        setPlaying(false);
                        setCurrentFrame((f) => Math.min(bundle.timeline.totalFrames - 1, f + 1));
                      }}
                      className="p-2 rounded-lg bg-[#171C28] hover:bg-[#202738] text-slate-200 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Shot Segment Bar + Scrubber */}
                  <div className="flex-1 flex flex-col gap-1">
                    <div className="flex items-center gap-1 h-2">
                      {bundle.timeline.shots.map((sh) => {
                        const pct = ((sh.endFrame - sh.startFrame) / Math.max(1, bundle.timeline.totalFrames)) * 100;
                        const isCur = activeShot?.id === sh.id;
                        return (
                          <button
                            key={sh.id}
                            type="button"
                            title={`${sh.id}: ${sh.title} (${sh.layout})`}
                            onClick={() => {
                              setPlaying(false);
                              setCurrentFrame(sh.startFrame);
                            }}
                            style={{ width: `${Math.max(4, pct)}%` }}
                            className={`h-full rounded-sm transition-colors cursor-pointer ${
                              isCur ? 'bg-amber-400' : 'bg-slate-700 hover:bg-slate-500'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <input
                      type="range"
                      aria-label="Timeline frame scrubber"
                      min={0}
                      max={Math.max(1, bundle.timeline.totalFrames - 1)}
                      value={currentFrame}
                      onChange={(e) => {
                        setPlaying(false);
                        setCurrentFrame(Number(e.target.value));
                      }}
                      className="w-full accent-amber-500 h-1.5 cursor-pointer"
                    />
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-300 shrink-0 text-right min-w-[138px]">
                    <span>
                      f{String(currentFrame).padStart(3, '0')}/{bundle.timeline.totalFrames}
                    </span>
                    <span className="text-slate-500 mx-1">·</span>
                    <span>
                      {(currentMs / 1000).toFixed(1)}s/{(bundle.timeline.totalDurationMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                </div>

                {/* Row 2: Aspect, Theme, Engine, Safe Zone, Audio Ducking, Exports */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06] text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Aspect Segmented Control */}
                    <div className="flex items-center p-0.5 bg-[#161B26] rounded-lg border border-white/[0.06]">
                      {(['9:16', '16:9', '1:1'] as const).map((ar) => (
                        <button
                          key={ar}
                          type="button"
                          onClick={() => {
                            setAspectRatio(ar);
                            void compileScript(markdown, ar, themeId);
                          }}
                          className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer transition-colors ${
                            aspectRatio === ar ? 'bg-slate-100 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {ar}
                        </button>
                      ))}
                    </div>

                    {/* Theme Selector */}
                    <select
                      aria-label="Chọn chủ đề 2.5D"
                      value={themeId}
                      onChange={(e) => setThemeId(e.target.value)}
                      className="bg-[#161B26] text-slate-200 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {THEME_PACK_LIST.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.name}
                        </option>
                      ))}
                    </select>

                    {/* Engine Toggle (2.5D vs 2D Legacy) */}
                    <div className="flex items-center p-0.5 bg-[#161B26] rounded-lg border border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => setEngineMode('2.5d')}
                        className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                          engineMode === '2.5d' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        2.5D Diorama
                      </button>
                      <button
                        type="button"
                        onClick={() => setEngineMode('2d')}
                        className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                          engineMode === '2d' ? 'bg-slate-200 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        2D Cũ
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSafeZone((s) => !s)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        showSafeZone
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                          : 'bg-[#161B26] border-white/[0.08] text-slate-300 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Safe Zone</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMusicEnabled((m) => !m)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        musicEnabled
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : 'bg-[#161B26] border-white/[0.08] text-slate-300 hover:text-white'
                      }`}
                    >
                      {musicEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      <span>Nhạc Ducking</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadTextFile(bundle.srt, 'subtitles.srt')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#161B26] border border-white/[0.08] text-slate-200 hover:bg-[#1E2433] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải .SRT</span>
                    </button>

                    <a
                      href={`/api/download/video?path=${encodeURIComponent(lastRenderedMp4Path)}`}
                      download="reconstructed-video.mp4"
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 hover:bg-amber-500/25 font-medium flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Tải MP4</span>
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Workflow A: Video Reverse Engineering View */}
        {activeTab === 'reverse' && (
          <ReverseEngineerPanel
            onSendBlueprintToForward={(bpMd, refPath) => {
              setBlueprintMarkdown(bpMd);
              setActiveReferencePath(refPath);
              setActiveTab('blueprint');
            }}
          />
        )}

        {/* Workflow B: Blueprint .md Forward Rendering & MP4 Export View */}
        {activeTab === 'blueprint' && (
          <BlueprintForwardPanel
            blueprintMarkdown={blueprintMarkdown}
            onBlueprintMarkdownChange={setBlueprintMarkdown}
            referenceAudioPath={activeReferencePath}
            onLoadProjectToStage={(compiled) => {
              setBundle(compiled);
              setAspectRatio(compiled.script.aspectRatio);
              setThemeId(compiled.script.theme);
              setCurrentFrame(0);
              setPlaying(false);
              setActiveTab('stage');
            }}
            onExportedMp4={(mp4Path) => {
              setLastRenderedMp4Path(mp4Path);
            }}
            captureWebglFrames={captureWebglFrames}
          />
        )}

        {/* Phase 8: Visual Comparison & Reconstruction QA View */}
        {activeTab === 'qa' && (
          <ComparisonQaPanel
            defaultReferencePath={activeReferencePath}
            defaultGeneratedPath={lastRenderedMp4Path}
          />
        )}

        {/* Legacy Studio Sub-tabs bar */}
        {activeTab === 'legacy' && (
          <div className="px-6 py-2.5 border-b border-white/[0.08] bg-[#0B0E15] flex items-center gap-6 text-xs font-medium shrink-0">
            {[
              { id: 'script' as const, label: 'Kịch bản Markdown' },
              { id: 'contact-sheet' as const, label: 'Contact Sheet & Critic Gate' },
              { id: 'timeline' as const, label: 'Timeline JSON & CLI' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setLegacySubTab(st.id)}
                className={`py-1 border-b-2 cursor-pointer transition-colors ${
                  legacySubTab === st.id
                    ? 'text-amber-400 border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}

        {/* Script .md Editor View */}
        {activeTab === 'legacy' && legacySubTab === 'script' && (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            <div className="lg:col-span-7 flex flex-col border-r border-white/[0.08] p-6 gap-4 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-semibold text-slate-50">Kịch bản Markdown (.md)</h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Hỗ trợ khai báo Bố cục (diorama-room, flyout-world, split-compare, infographic-stage), Đạo cụ, Hiệu
                    ứng VFX và Camera 2.5D.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Nạp kịch bản mẫu"
                    onChange={(e) => {
                      const preset = SAMPLE_SCRIPTS.find((s) => s.id === e.target.value);
                      if (preset) {
                        setMarkdown(preset.markdown);
                        void compileScript(preset.markdown);
                      }
                    }}
                    className="bg-[#141822] text-slate-200 border border-white/[0.1] rounded-lg px-3 py-2 text-xs cursor-pointer"
                  >
                    {SAMPLE_SCRIPTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        Mẫu: {p.label}
                      </option>
                    ))}
                  </select>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.txt"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const txt = await file.text();
                      setMarkdown(txt);
                      await compileScript(txt);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-2 rounded-lg bg-[#141822] border border-white/[0.1] text-xs font-medium text-slate-200 hover:bg-[#1C2230] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Mở file .md</span>
                  </button>
                </div>
              </div>

              <textarea
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                spellCheck={false}
                className="flex-1 min-h-[380px] w-full rounded-xl bg-[#0D1018] border border-white/[0.1] p-4 text-sm font-mono leading-relaxed text-slate-100 focus:outline-none focus:border-amber-400 resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isCompiling}
                    onClick={() => void compileScript(markdown, aspectRatio, themeId)}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Biên dịch & Xem sân khấu
                  </button>
                  <button
                    type="button"
                    disabled={isSynthesizing || !bundle}
                    onClick={() => void handleSynthesizeTts()}
                    className="px-3.5 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-200 font-medium text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{isSynthesizing ? 'Đang tổng hợp TTS...' : 'Tạo giọng đọc Local'}</span>
                  </button>
                </div>
                <span className="text-xs text-slate-400">
                  {statusMessage} · TTS local: {ttsStatus === 'ok' ? 'Sẵn sàng' : ttsStatus}
                </span>
              </div>
            </div>

            {/* Right column: Shot & Character Summary */}
            <div className="lg:col-span-5 p-6 overflow-y-auto flex flex-col gap-6 bg-[#0B0E15]">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Danh sách cảnh đã biên dịch</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Nhấn vào bất kỳ cảnh nào để nhảy thẳng tới khung hình 2.5D tương ứng.
                </p>
              </div>

              {bundle && (
                <div className="flex flex-col divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                  {bundle.timeline.shots.map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => {
                        setCurrentFrame(sh.startFrame);
                        setActiveTab('stage');
                      }}
                      className="py-3.5 text-left hover:bg-white/[0.02] transition-colors flex flex-col gap-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {sh.id} — {sh.title || 'Cảnh chưa đặt tên'}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-amber-400">
                          {(sh.durationMs / 1000).toFixed(1)}s
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-2 font-mono">
                        <span>{sh.layout}</span>
                        <span aria-hidden="true">·</span>
                        <span>cam: {sh.cameraRig?.preset ?? 'push-in'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sh.props.length} đạo cụ</span>
                        <span aria-hidden="true">·</span>
                        <span>{sh.vfx.length} VFX</span>
                      </div>
                      {sh.lines[0] && (
                        <p className="text-xs text-slate-300 line-clamp-2 mt-1">“{sh.lines[0].text}”</p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Contact Sheet & Critic Gate View */}
        {activeTab === 'legacy' && legacySubTab === 'contact-sheet' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-6 max-w-6xl w-full mx-auto flex flex-col gap-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <h1 className="text-xl font-semibold text-slate-50">Kiểm định Critic Gate & Contact Sheet</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Chụp khung hình đại diện giữa mỗi cảnh từ WebGL 2.5D và kiểm tra tự động vùng an toàn, phụ đề, đồng bộ
                  audio.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isCapturingSheet || !bundle}
                  onClick={() => void handleCaptureContactSheet()}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Grid2x2 className="w-4 h-4" />
                  <span>{isCapturingSheet ? 'Đang chụp ảnh...' : 'Chụp Contact Sheet'}</span>
                </button>
                {contactSheetUrl && (
                  <button
                    type="button"
                    onClick={() => downloadDataUrl(contactSheetUrl, 'contact-sheet.png')}
                    className="px-4 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-100 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải contact-sheet.png</span>
                  </button>
                )}
              </div>
            </div>

            {/* Critic Gate Checklist */}
            {criticReport && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-100">Kết quả kiểm tra tự động</h2>
                  <div className="text-xs font-mono tabular-nums text-slate-300 flex items-center gap-2">
                    <span>{criticReport.passed ? 'Đạt chuẩn xuất bản' : 'Cần khắc phục lỗi'}</span>
                    <span aria-hidden="true">·</span>
                    <span>Điểm Gate: {criticReport.score}/100</span>
                    <span aria-hidden="true">·</span>
                    <span>{criticReport.shotCount} cảnh</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {criticReport.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex items-start gap-3"
                    >
                      {chk.status === 'pass' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : chk.status === 'warn' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                          <span>{chk.label}</span>
                          <span className="text-xs text-slate-400 font-mono">
                            ({chk.status === 'pass' ? 'Đạt' : chk.status === 'warn' ? 'Lưu ý' : 'Lỗi'})
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">{chk.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Contact Sheet Grid */}
            <section className="flex flex-col gap-4">
              <h2 className="text-base font-semibold text-slate-100">Lưới ảnh đại diện từng cảnh</h2>
              {contactStills.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {contactStills.map((st) => (
                    <div
                      key={st.shotId}
                      className="rounded-xl overflow-hidden bg-[#0F131C] border border-white/[0.08] flex flex-col"
                    >
                      <img
                        src={st.dataUrl}
                        alt={`${st.shotId} — ${st.title}`}
                        className="w-full aspect-video object-contain bg-black"
                      />
                      <div className="p-3 flex items-center justify-between gap-2 text-xs border-t border-white/[0.06]">
                        <span className="font-medium text-slate-100 truncate">
                          {st.shotId} · {st.title}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400 shrink-0">
                          f{st.frame} · {(st.timeMs / 1000).toFixed(1)}s
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 rounded-xl border border-dashed border-white/[0.12] text-center flex flex-col items-center gap-3">
                  <Film className="w-6 h-6 text-slate-500" />
                  <p className="text-sm text-slate-300">
                    Nhấn “Chụp Contact Sheet” để trích xuất khung hình 2.5D đại diện tại mốc giữa của mỗi cảnh.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}

        {/* Timeline JSON Contract & CLI View */}
        {activeTab === 'legacy' && legacySubTab === 'timeline' && bundle && (
          <div className="flex-1 min-h-0 overflow-y-auto p-6 max-w-6xl w-full mx-auto flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <h1 className="text-xl font-semibold text-slate-50">Hợp đồng dữ liệu timeline.json & CLI</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Cầu nối chuẩn Zod giữa bộ biên dịch Markdown và Remotion / Three.js renderer.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      JSON.stringify(
                        { script: bundle.script, characters: bundle.characters, timeline: bundle.timeline },
                        null,
                        2,
                      ),
                      'timeline.json',
                      'application/json',
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4" />
                  <span>Tải timeline.json</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(bundle.srt, 'subtitles.srt')}
                  className="px-4 py-2 rounded-lg bg-[#161B26] border border-white/[0.1] hover:bg-[#1E2534] text-slate-100 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải subtitles.srt</span>
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0F131C] border border-white/[0.08] flex flex-col gap-2">
              <span className="text-xs font-medium text-slate-400">Lệnh CLI xuất bản Studio 2.5D</span>
              <code className="text-xs font-mono text-amber-300 bg-[#090B10] px-3 py-2 rounded-lg border border-white/[0.06] overflow-x-auto">
                npx tsx apps/studio/cli.ts render script.md --engine remotion --aspect {aspectRatio} --theme {themeId}{' '}
                --preset final-1080p
              </code>
            </div>

            <pre className="flex-1 p-4 rounded-xl bg-[#0D1018] border border-white/[0.08] text-xs font-mono text-slate-200 overflow-auto leading-relaxed">
              {JSON.stringify(bundle.timeline, null, 2)}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
}
