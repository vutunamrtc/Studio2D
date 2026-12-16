import React, { useImperativeHandle, useRef } from 'react';
import {
  getThemePack,
  groupWordsIntoPhrases,
  type Character,
  type Script,
  type Timeline,
} from '../../../../packages/core/index.js';
import { getContactSheetKeyframes } from '../../../../packages/critic/index.js';
import { Stage3D, type Stage3DHandle } from '../stage/Stage3D.js';
import { WordCaptions } from '../overlays/WordCaptions.js';

export interface ContactSheetShotStill {
  shotId: string;
  title: string;
  frame: number;
  timeMs: number;
  layout: string;
  dataUrl: string;
}

export interface Studio25DCompositionHandle {
  captureContactSheet: () => Promise<{
    stills: ContactSheetShotStill[];
    sheetDataUrl: string | null;
  }>;
  captureCompositeFrameAt: (frame: number, width?: number, height?: number) => Promise<string | null>;
  getCanvas: () => HTMLCanvasElement | null;
}

export interface Studio25DCompositionProps {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  currentFrame: number;
  themeOverride?: string;
  showSafeZone?: boolean;
  onWebglStatusChange?: (healthy: boolean) => void;
}

export const Studio25DComposition = React.forwardRef<Studio25DCompositionHandle, Studio25DCompositionProps>(
  function Studio25DComposition(
    { script, characters, timeline, currentFrame, themeOverride, showSafeZone = false, onWebglStatusChange },
    ref,
  ) {
    const stageRef = useRef<Stage3DHandle | null>(null);

    const clampedFrame = Math.max(0, Math.min(Math.round(currentFrame), Math.max(0, timeline.totalFrames - 1)));
    const currentMs = Math.round((clampedFrame * 1000) / Math.max(1, timeline.fps));
    const activeShot =
      timeline.shots.find((s) => clampedFrame >= s.startFrame && clampedFrame < s.endFrame) ??
      timeline.shots[timeline.shots.length - 1];
    const activeLine = activeShot?.lines.find((l) => currentMs >= l.startMs && currentMs < l.endMs) ?? null;
    const activeSubtitleStyle = timeline.subtitleStyle ?? script.subtitleStyle;

    // Deterministic transition progress (0..1 during transition intro of each shot)
    const transitionFrames = Math.max(
      1,
      Math.round(((activeShot?.transitionDurationMs ?? 250) * timeline.fps) / 1000),
    );
    const localFrame = activeShot ? Math.max(0, clampedFrame - activeShot.startFrame) : 0;
    const isTransitioning = Boolean(
      activeShot &&
        activeShot.startFrame > 0 &&
        activeShot.transition &&
        activeShot.transition !== 'cut' &&
        localFrame < transitionFrames,
    );
    const transitionProgress = isTransitioning ? Math.min(1, localFrame / transitionFrames) : 1;

    useImperativeHandle(ref, () => ({
      async captureContactSheet() {
        const stage = stageRef.current;
        if (!stage) return { stills: [], sheetDataUrl: null };

        const keyframes = getContactSheetKeyframes(timeline);
        const stills: ContactSheetShotStill[] = [];

        for (const kf of keyframes) {
          const dataUrl = stage.captureFrameDataUrl(kf.frame);
          if (dataUrl) {
            stills.push({ ...kf, dataUrl });
          }
        }
        stage.captureFrameDataUrl(clampedFrame);

        if (stills.length === 0) return { stills, sheetDataUrl: null };

        const cols = Math.min(3, stills.length);
        const rows = Math.ceil(stills.length / cols);
        const cellW = timeline.aspectRatio === '9:16' ? 360 : timeline.aspectRatio === '1:1' ? 420 : 560;
        const cellH = timeline.aspectRatio === '9:16' ? 640 : timeline.aspectRatio === '1:1' ? 420 : 315;
        const pad = 20;
        const labelH = 38;

        const sheetCanvas = document.createElement('canvas');
        sheetCanvas.width = cols * (cellW + pad) + pad;
        sheetCanvas.height = rows * (cellH + labelH + pad) + pad + 44;
        const ctx = sheetCanvas.getContext('2d')!;
        ctx.fillStyle = '#090B10';
        ctx.fillRect(0, 0, sheetCanvas.width, sheetCanvas.height);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 18px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          `Contact Sheet — ${script.title} (${timeline.aspectRatio} · ${themeOverride || script.theme})`,
          pad,
          30,
        );

        const loadImg = (src: string) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
          });

        for (let i = 0; i < stills.length; i += 1) {
          const st = stills[i]!;
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = pad + col * (cellW + pad);
          const y = 48 + pad + row * (cellH + labelH + pad);
          try {
            const img = await loadImg(st.dataUrl);
            ctx.drawImage(img, x, y, cellW, cellH);
          } catch {
            // Skip failed frame draw
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cellW, cellH);

          ctx.fillStyle = '#11141C';
          ctx.fillRect(x, y + cellH, cellW, labelH);
          ctx.fillStyle = '#F59E0B';
          ctx.font = '600 13px "JetBrains Mono", monospace';
          ctx.fillText(`${st.shotId} · f${st.frame}`, x + 10, y + cellH + 23);
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '500 13px "Be Vietnam Pro", sans-serif';
          ctx.fillText(st.title.slice(0, 28), x + 115, y + cellH + 23);
        }

        return { stills, sheetDataUrl: sheetCanvas.toDataURL('image/png') };
      },

      async captureCompositeFrameAt(targetFrame: number, outWidth?: number, outHeight?: number) {
        const stage = stageRef.current;
        if (!stage) return null;
        const rawDataUrl = stage.captureFrameDataUrl(targetFrame);
        if (!rawDataUrl) return null;

        const w = outWidth ?? (timeline.aspectRatio === '9:16' ? 540 : timeline.aspectRatio === '1:1' ? 720 : 960);
        const h = outHeight ?? (timeline.aspectRatio === '9:16' ? 960 : timeline.aspectRatio === '1:1' ? 720 : 540);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;

        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = rawDataUrl;
        });
        ctx.drawImage(img, 0, 0, w, h);

        // Burn captions deterministically onto composite frame
        const fMs = Math.round((targetFrame * 1000) / Math.max(1, timeline.fps));
        const fShot =
          timeline.shots.find((s) => targetFrame >= s.startFrame && targetFrame < s.endFrame) ??
          timeline.shots[timeline.shots.length - 1];
        const fLine = fShot?.lines.find((l) => fMs >= l.startMs && fMs < l.endMs) ?? null;

        if (script.captionsEnabled && fLine && fLine.words.length > 0) {
          const theme = getThemePack(themeOverride || script.theme);
          const isPort = timeline.aspectRatio === '9:16';
          const maxWords = activeSubtitleStyle?.maxWordsPerLine ?? (isPort ? 3 : 5);
          const phrases = groupWordsIntoPhrases(fLine.words, maxWords);
          const phrase =
            phrases.find((p) => fMs >= p.startMs && fMs <= p.endMs) ??
            phrases.find((p) => fMs < p.endMs) ??
            phrases[phrases.length - 1];
          if (phrase) {
            const fontSize = Math.round(w * (isPort ? 0.058 : 0.044));
            ctx.font = `900 ${fontSize}px "Be Vietnam Pro", sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            const y = isPort ? h * 0.74 : h * 0.87;
            const gap = Math.round(fontSize * 0.28);
            const wordItems = phrase.words.map((wd) => {
              const label = activeSubtitleStyle?.uppercase ? wd.word.toUpperCase() : wd.word;
              const isActive = fMs >= wd.startMs && fMs < wd.endMs;
              const isSpoken = fMs >= wd.endMs;
              const width = ctx.measureText(label).width;
              return { label, isActive, isSpoken, width };
            });
            const rawTotalW =
              wordItems.reduce((sum, item) => sum + item.width, 0) + Math.max(0, wordItems.length - 1) * gap;
            const maxAllowedW = w * 0.88;
            const fitScale = rawTotalW > maxAllowedW ? maxAllowedW / rawTotalW : 1;
            let cursorX = w / 2 - (rawTotalW * fitScale) / 2;

            const baseColor = activeSubtitleStyle?.color ?? '#FFFFFF';
            const highlightColor = activeSubtitleStyle?.highlightColor ?? theme.colors.captionHighlight;
            const strokeColor = activeSubtitleStyle?.outlineColor ?? theme.colors.captionStroke;

            for (const item of wordItems) {
              const itemW = item.width * fitScale;
              const popScale = fitScale * (item.isActive ? 1.12 : 1.0);
              ctx.save();
              ctx.translate(cursorX + itemW / 2, y);
              ctx.scale(popScale, popScale);
              ctx.textAlign = 'center';
              ctx.lineWidth = Math.max(6, fontSize * 0.22);
              ctx.strokeStyle = strokeColor;
              ctx.strokeText(item.label, 0, 0);
              ctx.fillStyle = item.isActive ? highlightColor : item.isSpoken ? baseColor : '#E2E8F0';
              ctx.fillText(item.label, 0, 0);
              ctx.restore();
              cursorX += itemW + gap * fitScale;
            }
          }
        }

        return canvas.toDataURL('image/jpeg', 0.94);
      },

      getCanvas() {
        return stageRef.current?.getCanvas() ?? null;
      },
    }));

    const isPortrait = timeline.aspectRatio === '9:16';

    let transitionOverlay: React.ReactNode = null;
    if (isTransitioning && activeShot) {
      const fadeAlpha = Math.max(0, 1 - transitionProgress);
      if (activeShot.transition === 'fade' || activeShot.transition === 'crossfade') {
        transitionOverlay = (
          <div
            className="pointer-events-none absolute inset-0 z-25 bg-black"
            style={{ opacity: fadeAlpha * (activeShot.transition === 'fade' ? 0.92 : 0.55) }}
          />
        );
      } else if (activeShot.transition === 'wipe-left' || activeShot.transition === 'slide-left') {
        transitionOverlay = (
          <div
            className="pointer-events-none absolute inset-y-0 left-0 z-25 bg-[#090B10]"
            style={{ width: `${(1 - transitionProgress) * 100}%` }}
          />
        );
      } else if (activeShot.transition === 'wipe-right' || activeShot.transition === 'slide-right') {
        transitionOverlay = (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 z-25 bg-[#090B10]"
            style={{ width: `${(1 - transitionProgress) * 100}%` }}
          />
        );
      } else if (activeShot.transition === 'whip-pan') {
        transitionOverlay = (
          <div
            className="pointer-events-none absolute inset-0 z-25 bg-amber-100/20"
            style={{ opacity: fadeAlpha }}
          />
        );
      }
    }

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#090B10]">
        <Stage3D
          ref={stageRef}
          script={script}
          characters={characters}
          timeline={timeline}
          currentFrame={clampedFrame}
          themeOverride={themeOverride}
          onWebglStatusChange={onWebglStatusChange}
        />

        {transitionOverlay}

        <WordCaptions
          activeLine={activeLine}
          currentMs={currentMs}
          fps={timeline.fps}
          aspectRatio={timeline.aspectRatio}
          themeId={themeOverride || script.theme}
          enabled={script.captionsEnabled}
          subtitleStyle={activeSubtitleStyle}
        />

        {showSafeZone && (
          <div className="pointer-events-none absolute inset-0 z-30">
            <div
              className="absolute border border-dashed border-amber-400/70"
              style={{
                left: isPortrait ? '8%' : '10%',
                right: isPortrait ? '8%' : '10%',
                top: isPortrait ? '10%' : '8%',
                bottom: isPortrait ? '22%' : '10%',
              }}
            />
            {isPortrait && (
              <div
                className="absolute inset-x-0 bottom-0 bg-amber-500/10 border-t border-dashed border-amber-400/80 flex items-center justify-center"
                style={{ height: '22%' }}
              >
                <span className="text-[11px] font-mono text-amber-300 tracking-wide">
                  Vùng chừa phụ đề & UI 9:16 (22%)
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
);
