import { describe, expect, it } from 'vitest';
import { buildTimeline, ScriptSchema } from '../core/index.js';
import { buildAssSubtitles } from './index.js';

describe('ASS Subtitles (Step 1)', () => {
  it('groups phrases to <= 3 words with no line breaks and 28% bottom margin in 9:16', () => {
    const script = ScriptSchema.parse({
      title: 'Test',
      aspectRatio: '9:16',
      music: 'lofi',
      musicVolume: 0.18,
      captionsEnabled: true,
      theme: 'night-workshop',
      shots: [
        {
          id: 'SH001',
          title: 'Intro',
          background: { kind: 'svg-2d', presetId: 'room', parallaxDepth: 0.35 },
          camera: 'zoom-in',
          transition: 'cut',
          characters: [],
          lines: [
            {
              speaker: 'narrator',
              text: 'In the dark, a small spark lights up everything in a second.',
              emotion: 'neutral',
              pauseAfterMs: 250,
            },
          ],
          minDurationMs: 1800,
        },
      ],
    });

    const timeline = buildTimeline(script, {}, { aspectRatio: '9:16', preset: 'final-1080p' });
    const ass = buildAssSubtitles(timeline, script);

    expect(ass).toContain('WrapStyle: 2');
    expect(ass).toContain(`PlayResX: 1080`);
    expect(ass).toContain(`PlayResY: 1920`);
    expect(ass).toContain(`,${Math.round(1920 * 0.28)},1`);

    const dialogues = ass
      .split('\n')
      .filter((l) => l.startsWith('Dialogue:'))
      .map((l) => l.split(',,')[1] ?? '');

    expect(dialogues.length).toBeGreaterThanOrEqual(4);
    for (const text of dialogues) {
      expect(text).not.toContain('\\N');
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      expect(wordCount).toBeLessThanOrEqual(3);
    }
  });
});
