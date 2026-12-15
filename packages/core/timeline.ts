import {
  getStageDimensions,
  type AspectRatio,
  type AudioLineMeta,
  type ExportPreset,
  type Script,
  type Timeline,
  type TimelineLine,
  type TimelineShot,
} from './schemas.js';

export function makeLineKey(shotId: string, lineIndex: number): string {
  return `${shotId}-${lineIndex}`;
}

export function msToFrame(ms: number, fps: number): number {
  return Math.max(0, Math.round((ms * fps) / 1000));
}

export function estimateLineDurationMs(text: string, speed = 1.0): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const safeSpeed = Math.max(0.5, Math.min(2.0, speed));
  return Math.max(1200, Math.round(((words / 2.8) * 1000) / safeSpeed) + 350);
}

export function buildTimeline(
  script: Script,
  audioMap: Readonly<Record<string, AudioLineMeta>> = {},
  options: { fps?: number; preset?: ExportPreset; aspectRatio?: AspectRatio; ttsSpeed?: number } = {},
): Timeline {
  const fps = options.fps ?? 30;
  const preset = options.preset ?? 'final-1080p';
  const aspectRatio = options.aspectRatio ?? script.aspectRatio;
  const dims = getStageDimensions(aspectRatio, preset);
  const speed = options.ttsSpeed ?? 1.0;

  let cursorMs = 0;
  const shots: TimelineShot[] = [];

  script.shots.forEach((shot, index) => {
    const shotStartMs = cursorMs;
    const lines: TimelineLine[] = [];

    shot.lines.forEach((line, lineIndex) => {
      const key = makeLineKey(shot.id, lineIndex);
      const audio = audioMap[key];
      const durMs = audio?.durationMs ?? estimateLineDurationMs(line.text, speed);
      const startMs = cursorMs;
      const endMs = startMs + durMs;

      lines.push({
        key,
        speaker: line.speaker,
        text: line.text,
        emotion: line.emotion,
        pose: line.pose ?? 'talk',
        startMs,
        endMs,
        durationMs: durMs,
        envelope: audio?.envelope ?? [],
        envelopeWindowMs: audio?.envelopeWindowMs ?? 40,
      });

      cursorMs = endMs + (line.pauseAfterMs ?? 250);
    });

    const minEnd = shotStartMs + shot.minDurationMs;
    if (cursorMs < minEnd) {
      cursorMs = minEnd;
    }

    const shotEndMs = cursorMs;
    shots.push({
      id: shot.id,
      index,
      startMs: shotStartMs,
      endMs: shotEndMs,
      durationMs: Math.max(1, shotEndMs - shotStartMs),
      startFrame: msToFrame(shotStartMs, fps),
      endFrame: msToFrame(shotEndMs, fps),
      lines,
    });
  });

  const totalDurationMs = Math.max(1, cursorMs);
  return {
    fps,
    width: dims.width,
    height: dims.height,
    totalDurationMs,
    totalFrames: Math.max(1, msToFrame(totalDurationMs, fps)),
    shots,
  };
}

function formatSrtTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const millis = ms % 1000;
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

export function buildSrt(timeline: Timeline): string {
  const blocks: string[] = [];
  let idx = 1;
  for (const shot of timeline.shots) {
    for (const line of shot.lines) {
      blocks.push(`${idx}\n${formatSrtTime(line.startMs)} --> ${formatSrtTime(line.endMs)}\n${line.text.trim()}`);
      idx += 1;
    }
  }
  return `${blocks.join('\n\n')}\n`;
}
