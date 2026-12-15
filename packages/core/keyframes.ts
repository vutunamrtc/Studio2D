import type { AnimationTrack, Easing, KeyframeValue, Vec3 } from './schemas.js';

export function applyEasing(t: number, easing: Easing = 'ease-in-out'): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return x;
    case 'ease-in':
      return x * x * x;
    case 'ease-out':
      return 1 - Math.pow(1 - x, 3);
    case 'ease-in-out':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'spring': {
      const damping = 7.5;
      const freq = 14;
      return 1 - Math.exp(-damping * x) * Math.cos(freq * x);
    }
    case 'step':
      return x >= 1 ? 1 : 0;
  }
}

function interpolateValue(a: KeyframeValue, b: KeyframeValue, u: number): KeyframeValue {
  if (typeof a === 'number' && typeof b === 'number') {
    return a + (b - a) * u;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return [
      a[0] + (b[0] - a[0]) * u,
      a[1] + (b[1] - a[1]) * u,
      a[2] + (b[2] - a[2]) * u,
    ] as Vec3;
  }
  return u >= 0.5 ? b : a;
}

/**
 * Deterministically evaluates a data-driven AnimationTrack at local scene time (in seconds).
 * Returns undefined if the track hasn't started yet and has no active initial hold.
 */
export function evaluateAnimationTrack(track: AnimationTrack, localSec: number): KeyframeValue | undefined {
  const span = Math.max(0.001, track.endSec - track.startSec);

  if (localSec < track.startSec) {
    return undefined;
  }

  let effectiveSec = localSec;
  if (track.loop && localSec > track.endSec) {
    const cycle = (localSec - track.startSec) % span;
    effectiveSec = track.startSec + cycle;
  } else if (localSec >= track.endSec) {
    if (track.keyframes && track.keyframes.length > 0) {
      return track.keyframes[track.keyframes.length - 1]!.value;
    }
    return track.to ?? track.from;
  }

  if (track.keyframes && track.keyframes.length >= 2) {
    const sorted = [...track.keyframes].sort((a, b) => a.timeSec - b.timeSec);
    if (effectiveSec <= sorted[0]!.timeSec) return sorted[0]!.value;
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const curr = sorted[i]!;
      const next = sorted[i + 1]!;
      if (effectiveSec >= curr.timeSec && effectiveSec <= next.timeSec) {
        const segSpan = Math.max(0.0001, next.timeSec - curr.timeSec);
        const rawT = (effectiveSec - curr.timeSec) / segSpan;
        const u = applyEasing(rawT, next.easing ?? track.easing);
        return interpolateValue(curr.value, next.value, u);
      }
    }
    return sorted[sorted.length - 1]!.value;
  }

  if (track.from !== undefined && track.to !== undefined) {
    const rawT = (effectiveSec - track.startSec) / span;
    const u = applyEasing(rawT, track.easing);
    return interpolateValue(track.from, track.to, u);
  }

  return track.to ?? track.from;
}

export interface EvaluatedTargetOverrides {
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
  opacity?: number;
  emissiveIntensity?: number;
  emotion?: string;
  pose?: string;
}

export function evaluateTargetAnimations(
  tracks: ReadonlyArray<AnimationTrack>,
  targetType: AnimationTrack['targetType'],
  targetId: string,
  localSec: number,
): EvaluatedTargetOverrides {
  const out: EvaluatedTargetOverrides = {};
  for (const track of tracks) {
    if (track.targetType !== targetType || track.targetId !== targetId) continue;
    const val = evaluateAnimationTrack(track, localSec);
    if (val === undefined) continue;
    if (track.property === 'position' && Array.isArray(val)) {
      out.position = val;
    } else if (track.property === 'rotation' && Array.isArray(val)) {
      out.rotation = val;
    } else if (track.property === 'scale' && typeof val === 'number') {
      out.scale = val;
    } else if (track.property === 'opacity' && typeof val === 'number') {
      out.opacity = Math.max(0, Math.min(1, val));
    } else if (track.property === 'emissiveIntensity' && typeof val === 'number') {
      out.emissiveIntensity = Math.max(0, val);
    } else if (track.property === 'emotion' && typeof val === 'string') {
      out.emotion = val;
    } else if (track.property === 'pose' && typeof val === 'string') {
      out.pose = val;
    }
  }
  return out;
}
