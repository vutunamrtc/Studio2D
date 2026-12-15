import { describe, expect, it } from 'vitest';
import {
  applyEasing,
  evaluateAnimationTrack,
  evaluateTargetAnimations,
} from './keyframes.js';
import type { AnimationTrack } from './schemas.js';

describe('Keyframe & Animation Track Engine', () => {
  it('evaluates all easing curves deterministically within expected bounds', () => {
    expect(applyEasing(0, 'linear')).toBe(0);
    expect(applyEasing(1, 'linear')).toBe(1);
    expect(applyEasing(0.5, 'linear')).toBe(0.5);

    expect(applyEasing(0.5, 'ease-in')).toBeLessThan(0.5);
    expect(applyEasing(0.5, 'ease-out')).toBeGreaterThan(0.5);
    expect(applyEasing(0.5, 'ease-in-out')).toBeCloseTo(0.5, 5);

    expect(applyEasing(0.4, 'step')).toBe(0);
    expect(applyEasing(1, 'step')).toBe(1);

    // Spring settles near 1 at t=1 and stays finite mid-flight
    expect(applyEasing(0, 'spring')).toBe(0);
    expect(applyEasing(1, 'spring')).toBeCloseTo(1, 3);
    expect(Number.isFinite(applyEasing(0.5, 'spring'))).toBe(true);
  });

  it('interpolates Vec3 position and numeric emissiveIntensity smoothly across startSec..endSec', () => {
    const posTrack: AnimationTrack = {
      id: 'move-actor',
      targetType: 'actor',
      targetId: 'inventor',
      property: 'position',
      startSec: 1,
      endSec: 3,
      from: [-2, 0, 0],
      to: [2, 1, -1],
      easing: 'linear',
      loop: false,
    };

    // Before startSec, track does not override base state
    expect(evaluateAnimationTrack(posTrack, 0)).toBeUndefined();
    expect(evaluateAnimationTrack(posTrack, 1)).toEqual([-2, 0, 0]);
    expect(evaluateAnimationTrack(posTrack, 2)).toEqual([0, 0.5, -0.5]);
    expect(evaluateAnimationTrack(posTrack, 4)).toEqual([2, 1, -1]);

    const glowTrack: AnimationTrack = {
      id: 'pulse-glow',
      targetType: 'prop',
      targetId: 'amber',
      property: 'emissiveIntensity',
      startSec: 0,
      endSec: 2,
      from: 0.4,
      to: 2.4,
      easing: 'linear',
      loop: true,
    };

    expect(evaluateAnimationTrack(glowTrack, 1)).toBeCloseTo(1.4, 5);
    // Looping wraps back after endSec
    expect(evaluateAnimationTrack(glowTrack, 3)).toBeCloseTo(1.4, 5);
  });

  it('handles multi-keyframe sequences and discrete string tracks (emotion/pose)', () => {
    const emotionTrack: AnimationTrack = {
      id: 'shock-seq',
      targetType: 'actor',
      targetId: 'cat',
      property: 'emotion',
      startSec: 0,
      endSec: 4,
      easing: 'step',
      loop: false,
      keyframes: [
        { timeSec: 0, value: 'calm' },
        { timeSec: 1.5, value: 'electrocuted' },
        { timeSec: 3.0, value: 'surprised' },
      ],
    };

    expect(evaluateAnimationTrack(emotionTrack, 0.5)).toBe('calm');
    expect(evaluateAnimationTrack(emotionTrack, 2.0)).toBe('electrocuted');
    expect(evaluateAnimationTrack(emotionTrack, 3.5)).toBe('surprised');
  });

  it('merges multiple tracks targeting the same actor into one evaluated override map', () => {
    const tracks: AnimationTrack[] = [
      {
        id: 't1',
        targetType: 'actor',
        targetId: 'host',
        property: 'scale',
        startSec: 0,
        endSec: 2,
        from: 1,
        to: 1.5,
        easing: 'linear',
        loop: false,
      },
      {
        id: 't2',
        targetType: 'actor',
        targetId: 'host',
        property: 'opacity',
        startSec: 0,
        endSec: 2,
        from: 0.2,
        to: 1,
        easing: 'linear',
        loop: false,
      },
      {
        id: 't3',
        targetType: 'prop',
        targetId: 'lamp',
        property: 'scale',
        startSec: 0,
        endSec: 2,
        from: 1,
        to: 2,
        easing: 'linear',
        loop: false,
      },
    ];

    const hostOv = evaluateTargetAnimations(tracks, 'actor', 'host', 1);
    expect(hostOv.scale).toBeCloseTo(1.25, 5);
    expect(hostOv.opacity).toBeCloseTo(0.6, 5);

    const propOv = evaluateTargetAnimations(tracks, 'prop', 'lamp', 1);
    expect(propOv.scale).toBeCloseTo(1.5, 5);
  });
});
