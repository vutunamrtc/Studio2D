import React, { useImperativeHandle, useRef } from 'react';
import {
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
        // Khôi phục frame hiện tại sau khi chụp xong
        stage.captureFrameDataUrl(clampedFrame);

        if (stills.length === 0) return { stills, sheetDataUrl: null };

        // Ghép các ảnh đại diện thành 1 tấm Contact Sheet PNG có nhãn từng cảnh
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
      getCanvas() {
        return stageRef.current?.getCanvas() ?? null;
      },
    }));

    const isPortrait = timeline.aspectRatio === '9:16';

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

        <WordCaptions
          activeLine={activeLine}
          currentMs={currentMs}
          fps={timeline.fps}
          aspectRatio={timeline.aspectRatio}
          themeId={themeOverride || script.theme}
          enabled={script.captionsEnabled}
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
