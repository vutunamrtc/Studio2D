import React from 'react';
import {
  getThemePack,
  groupWordsIntoPhrases,
  type AspectRatio,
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
}

/**
 * <WordCaptions /> (Sprint 4 Task 4.2):
 * - Nhóm từ theo cụm 2–4 từ tránh tràn chiều ngang 9:16
 * - Hiệu ứng pop-in từng từ bằng springValue() deterministic
 * - Font Be Vietnam Pro ExtraBold, viền đen dày + tô màu nổi bật từ đang đọc
 */
export const WordCaptions: React.FC<WordCaptionsProps> = ({
  activeLine,
  currentMs,
  fps,
  aspectRatio,
  themeId,
  enabled,
}) => {
  if (!enabled || !activeLine || activeLine.words.length === 0) return null;

  const theme = getThemePack(themeId);
  const isPortrait = aspectRatio === '9:16';
  const phrases = groupWordsIntoPhrases(activeLine.words, isPortrait ? 3 : 5);
  const activePhrase =
    phrases.find((p) => currentMs >= p.startMs && currentMs <= p.endMs) ??
    phrases.find((p) => currentMs < p.endMs) ??
    phrases[phrases.length - 1];

  if (!activePhrase) return null;

  const bottomOffset = isPortrait ? '19%' : aspectRatio === '1:1' ? '10%' : '8%';

  return (
    <div
      className="pointer-events-none absolute inset-x-0 flex justify-center px-5 z-20"
      style={{ bottom: bottomOffset }}
    >
      <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1 max-w-[92%] text-center leading-tight">
        {activePhrase.words.map((w, idx) => {
          const isCurrent = currentMs >= w.startMs && currentMs < w.endMs;
          const isSpoken = currentMs >= w.startMs;
          const wordAgeFrames = Math.max(0, ((currentMs - w.startMs) * fps) / 1000);
          const popSpring = isSpoken
            ? springValue({ frame: wordAgeFrames, fps, stiffness: 320, damping: 16 })
            : 0.92;
          const scale = isCurrent ? 1 + (popSpring - 0.85) * 0.22 : isSpoken ? 1 : 0.94;
          const color = isCurrent ? theme.colors.captionHighlight : isSpoken ? '#FFFFFF' : 'rgba(255,255,255,0.68)';

          return (
            <span
              key={`${w.startMs}-${idx}`}
              className="inline-block font-extrabold tracking-tight select-none"
              style={{
                fontFamily: "'Be Vietnam Pro', sans-serif",
                fontSize: isPortrait ? 'clamp(1.1rem, 2.3vw, 1.55rem)' : 'clamp(1.25rem, 2.4vw, 1.85rem)',
                color,
                transform: `scale(${scale.toFixed(3)})`,
                WebkitTextStroke: `2.5px ${theme.colors.captionStroke}`,
                paintOrder: 'stroke fill',
                textShadow: `0 4px 12px rgba(0, 0, 0, 0.92), 0 0 2px ${theme.colors.captionStroke}`,
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
