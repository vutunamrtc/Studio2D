import React from 'react';
import {
  getThemePack,
  groupWordsIntoPhrases,
  type AspectRatio,
  type SubtitleStyle,
  type TimelineLine,
} from '../../../../packages/core/index.js';
import { springValue } from '../stage/deterministicMath.js';

export interface WordCaptionsProps {
  activeLine: TimelineLine | null;
  currentMs: number;
  fps: number;
  aspectRatio: AspectRatio;
  themeId: string;
  enabled: boolean;
  subtitleStyle?: SubtitleStyle;
}

/**
 * <WordCaptions />:
 * - Nhóm từ theo cụm 2–4 từ tránh tràn chiều ngang 9:16
 * - Hiệu ứng pop-in từng từ bằng springValue() deterministic
 * - Hỗ trợ Blueprint SubtitleStyle (uppercase, stroke đen dày, vị trí linh hoạt)
 */
export const WordCaptions: React.FC<WordCaptionsProps> = ({
  activeLine,
  currentMs,
  fps,
  aspectRatio,
  themeId,
  enabled,
  subtitleStyle,
}) => {
  if (!enabled || !activeLine || activeLine.words.length === 0) return null;

  const theme = getThemePack(themeId);
  const isPortrait = aspectRatio === '9:16';
  const maxWords = subtitleStyle?.maxWordsPerLine ?? (isPortrait ? 3 : 5);
  const phrases = groupWordsIntoPhrases(activeLine.words, maxWords);
  const activePhrase =
    phrases.find((p) => currentMs >= p.startMs && currentMs <= p.endMs) ??
    phrases.find((p) => currentMs < p.endMs) ??
    phrases[phrases.length - 1];

  if (!activePhrase) return null;

  const pos = subtitleStyle?.position ?? 'bottom';
  const positionStyle: React.CSSProperties =
    pos === 'top'
      ? { top: isPortrait ? '12%' : '8%' }
      : pos === 'center'
        ? { top: '50%', transform: 'translateY(-50%)' }
        : { bottom: isPortrait ? '19%' : aspectRatio === '1:1' ? '10%' : '8%' };

  const baseColor = subtitleStyle?.color ?? '#FFFFFF';
  const highlightColor = subtitleStyle?.highlightColor ?? theme.colors.captionHighlight;
  const strokeColor = subtitleStyle?.outlineColor ?? theme.colors.captionStroke;
  const strokeWidth = subtitleStyle?.outlineWidth ?? 3;
  const uppercase = subtitleStyle?.uppercase ?? false;
  const animMode = subtitleStyle?.animation ?? 'pop';

  return (
    <div
      className="pointer-events-none absolute inset-x-0 flex justify-center px-5 z-20"
      style={positionStyle}
    >
      <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 max-w-[92%] text-center leading-tight">
        {activePhrase.words.map((w, idx) => {
          const isCurrent = currentMs >= w.startMs && currentMs < w.endMs;
          const isSpoken = currentMs >= w.startMs;
          const wordAgeFrames = Math.max(0, ((currentMs - w.startMs) * fps) / 1000);
          const popSpring = isSpoken
            ? springValue({ frame: wordAgeFrames, fps, stiffness: 320, damping: 16 })
            : 0.92;
          const scale =
            animMode === 'none'
              ? 1
              : isCurrent
                ? 1 + (popSpring - 0.85) * 0.22
                : isSpoken
                  ? 1
                  : 0.95;
          const color = isCurrent ? highlightColor : isSpoken ? baseColor : 'rgba(255,255,255,0.78)';
          const text = uppercase ? w.word.toUpperCase() : w.word;

          return (
            <span
              key={`${w.startMs}-${idx}`}
              className="inline-block font-extrabold tracking-tight select-none"
              style={{
                fontFamily: subtitleStyle?.font ? `'${subtitleStyle.font}', sans-serif` : "'Be Vietnam Pro', sans-serif",
                fontSize: isPortrait ? 'clamp(1.15rem, 2.4vw, 1.65rem)' : 'clamp(1.25rem, 2.4vw, 1.85rem)',
                color,
                transform: `scale(${scale.toFixed(3)})`,
                WebkitTextStroke: `${strokeWidth}px ${strokeColor}`,
                paintOrder: 'stroke fill',
                textShadow: `0 4px 12px rgba(0, 0, 0, 0.94), 0 0 3px ${strokeColor}`,
              }}
            >
              {text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
