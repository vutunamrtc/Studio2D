/**
 * Deterministic math utilities for Studio 2.5D (100% pure from frame & seed).
 * Thay thế hoàn toàn Math.random() / Date.now() để đảm bảo render song song không lệch frame.
 */

export function hashStringSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG in [0, 1) keyed by string seed (tương đương random(seed) của Remotion). */
export function seededRandom(seed: string): number {
  let a = hashStringSeed(seed) || 1;
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Analytical damped spring (tương đương Remotion spring()) — tính thuần từ frame, không giữ state.
 * Giá trị đi từ 0 -> 1 với độ nảy tự nhiên (overshoot nhẹ theo damping/stiffness).
 */
export function springValue(params: {
  frame: number;
  fps: number;
  stiffness?: number;
  damping?: number;
  mass?: number;
}): number {
  const { frame, fps, stiffness = 180, damping = 14, mass = 1 } = params;
  if (frame <= 0) return 0;
  const t = frame / Math.max(1, fps);
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const envelope = Math.exp(-zeta * omega0 * t);
    const val =
      1 - envelope * (Math.cos(omegaD * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(omegaD * t));
    return val;
  }
  const envelope = Math.exp(-omega0 * t);
  return 1 - envelope * (1 + omega0 * t);
}
