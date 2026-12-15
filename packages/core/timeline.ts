import {
  getStageDimensions,
  type AspectRatio,
  type AudioLineMeta,
  type CameraRig,
  type ExportPreset,
  type Script,
  type Shot,
  type Timeline,
  type TimelineLine,
  type TimelineShot,
  type VfxEvent,
} from './schemas.js';
import { buildWordTimings } from './visemes.js';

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

export function resolveDefaultCameraRig(shot: Shot, aspectRatio: AspectRatio): CameraRig {
  if (shot.cameraRig) {
    return shot.cameraRig;
  }

  const isPortrait = aspectRatio === '9:16';
  // Safe Zone 9:16: đẩy target Y thấp nhẹ để đẩy chủ thể lên trên vùng phụ đề 22% phía dưới
  const targetY = isPortrait ? 0.92 : 1.25;
  const baseZ = shot.shotSize === 'close-up' ? 4.3 : shot.shotSize === 'medium' ? 5.6 : 7.0;
  const portraitZBoost = isPortrait ? 1.55 : aspectRatio === '1:1' ? 0.65 : 0;
  const z = baseZ + portraitZBoost;

  if (shot.layout === 'flyout-world' || shot.camera === 'flyout') {
    return {
      preset: 'flyout',
      from: [0.2, 1.95, 4.6 + portraitZBoost],
      to: [5.4, 7.6, 11.2 + portraitZBoost],
      target: [0, 1.05, 0],
      fov: 38,
      dof: false,
      dofFocusDistance: 6.5,
    };
  }

  if (shot.layout === 'split-compare') {
    return {
      preset: shot.camera === 'static' ? 'static' : 'push-in',
      from: [0, 2.2, 6.4 + portraitZBoost],
      to: [0, 2.05, 5.5 + portraitZBoost],
      target: [0, targetY + 0.15, 0],
      fov: 35,
      dof: false,
      dofFocusDistance: 6.0,
    };
  }

  switch (shot.camera) {
    case 'pan-left':
      return {
        preset: 'pan-left',
        from: [1.3, 2.1, z],
        to: [-1.3, 2.1, z],
        target: [0, targetY, 0],
        fov: 35,
        dof: shot.shotSize === 'close-up',
        dofFocusDistance: z,
      };
    case 'pan-right':
      return {
        preset: 'pan-right',
        from: [-1.3, 2.1, z],
        to: [1.3, 2.1, z],
        target: [0, targetY, 0],
        fov: 35,
        dof: shot.shotSize === 'close-up',
        dofFocusDistance: z,
      };
    case 'pull-out':
    case 'zoom-out':
      return {
        preset: 'pull-out',
        from: [0, 1.95, z - 1.15],
        to: [0, 2.2, z + 0.45],
        target: [0, targetY, 0],
        fov: 35,
        dof: false,
        dofFocusDistance: z,
      };
    case 'shake':
      return {
        preset: 'shake',
        from: [0, 2.05, z - 0.3],
        to: [0, 2.0, z - 0.85],
        target: [0, targetY, 0],
        fov: 36,
        dof: true,
        dofFocusDistance: z - 0.6,
      };
    case 'static':
      return {
        preset: 'static',
        from: [0, 2.1, z],
        to: [0, 2.1, z],
        target: [0, targetY, 0],
        fov: 35,
        dof: false,
        dofFocusDistance: z,
      };
    case 'push-in':
    case 'zoom-in':
    default:
      return {
        preset: 'push-in',
        from: [0, 2.25, z + 0.55],
        to: [0, 2.0, z - 0.65],
        target: [0, targetY, 0],
        fov: 35,
        dof: shot.shotSize === 'close-up',
        dofFocusDistance: z - 0.2,
      };
  }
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
      const hasExplicitRange =
        line.explicitStartMs !== undefined && line.explicitEndMs !== undefined && line.explicitEndMs > line.explicitStartMs;
      const startMs = hasExplicitRange ? shotStartMs + line.explicitStartMs! : cursorMs;
      const durMs = hasExplicitRange
        ? Math.max(100, line.explicitEndMs! - line.explicitStartMs!)
        : (audio?.durationMs ?? estimateLineDurationMs(line.text, speed));
      const endMs = startMs + durMs;
      const words = buildWordTimings(line.text, startMs, endMs, audio?.words);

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
        words,
        audioUrl: audio?.audioUrl,
      });

      cursorMs = Math.max(cursorMs, endMs + (hasExplicitRange ? 0 : (line.pauseAfterMs ?? 250)));
    });

    if (shot.explicitDurationMs !== undefined) {
      cursorMs = shotStartMs + shot.explicitDurationMs;
    } else {
      const minEnd = shotStartMs + shot.minDurationMs;
      if (cursorMs < minEnd) {
        cursorMs = minEnd;
      }
    }

    const shotEndMs = cursorMs;
    const startFrame = msToFrame(shotStartMs, fps);
    const endFrame = Math.max(startFrame + 1, msToFrame(shotEndMs, fps));
    const shotDurationFrames = endFrame - startFrame;

    const resolvedVfx: VfxEvent[] = (shot.vfx ?? []).map((ev) => ({
      ...ev,
      startFrame: Math.max(0, Math.min(ev.startFrame, shotDurationFrames - 1)),
      endFrame: Math.max(1, Math.min(ev.endFrame, shotDurationFrames)),
    }));

    shots.push({
      id: shot.id,
      index,
      title: shot.title,
      layout: shot.layout ?? 'diorama-room',
      transition: shot.transition ?? 'cut',
      transitionDurationMs: shot.transitionDurationMs ?? 300,
      lightingOverride: shot.lightingOverride,
      cameraRig: resolveDefaultCameraRig(shot, aspectRatio),
      actors: shot.actors ?? [],
      props: shot.props ?? [],
      vfx: resolvedVfx,
      animations: shot.animations ?? [],
      startMs: shotStartMs,
      endMs: shotEndMs,
      durationMs: Math.max(1, shotEndMs - shotStartMs),
      startFrame,
      endFrame,
      lines,
    });
  });

  const totalDurationMs = Math.max(1, cursorMs);
  return {
    fps,
    width: dims.width,
    height: dims.height,
    aspectRatio,
    theme: script.theme || 'science-lab',
    subtitleStyle: script.subtitleStyle,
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
