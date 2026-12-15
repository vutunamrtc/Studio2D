import { describe, expect, it } from 'vitest';
import {
  buildTimeline,
  buildWordTimings,
  computeMusicDuckingVolume,
  getVisemeAtMs,
  mapVietnameseSyllableToViseme,
} from './index.js';
import { compileMarkdownScript } from '../director/index.js';
import { evaluateCriticGate } from '../critic/index.js';

describe('Studio 2.5D visemes, timeline & critic gate', () => {
  it('maps Vietnamese syllables accurately to 6 visemes', () => {
    expect(mapVietnameseSyllableToViseme('sáng')).toBe('A');
    expect(mapVietnameseSyllableToViseme('bóng')).toBe('O');
    expect(mapVietnameseSyllableToViseme('điện')).toBe('E');
    expect(mapVietnameseSyllableToViseme('chút')).toBe('U');
    expect(mapVietnameseSyllableToViseme('bình')).toBe('E');
    expect(mapVietnameseSyllableToViseme('...')).toBe('REST');
  });

  it('produces bilabial M onset and smooth audio ducking', () => {
    const words = buildWordTimings('bình phát sáng', 0, 1500);
    expect(words.length).toBe(3);
    expect(getVisemeAtMs(words, 20)).toBe('M');
    expect(getVisemeAtMs(words, 1600)).toBe('REST');

    const md = `---
title: Thí nghiệm tĩnh điện
aspect: 9:16
theme: science-lab
---

## Cảnh 1: Bàn thí nghiệm
Bố cục: diorama-room
Đạo cụ: tesla-coil, glow-flask, desk-lamp
Hiệu ứng: electric-spark, cable-pulse
Camera: push-in
Boong (ngac nhien): Nhìn bình thủy tinh phát sáng trên bàn này!

## Cảnh 2: Bay ra toàn cảnh
Bố cục: flyout-world
Camera: flyout
Boong (vui): Điện năng đang lan tỏa khắp cả khu phố.
`;
    const compiled = compileMarkdownScript(md);
    const timeline = buildTimeline(compiled.script);
    expect(timeline.shots.length).toBe(2);
    expect(timeline.shots[0]!.vfx.length).toBeGreaterThanOrEqual(2);
    expect(timeline.shots[1]!.layout).toBe('flyout-world');
    expect(timeline.shots[1]!.cameraRig?.preset).toBe('flyout');

    const lineStart = timeline.shots[0]!.lines[0]!.startMs;
    expect(computeMusicDuckingVolume(timeline, lineStart + 100)).toBe(0.15);

    const report = evaluateCriticGate({
      script: compiled.script,
      characters: compiled.characters,
      timeline,
    });
    expect(report.passed).toBe(true);
    expect(report.score).toBeGreaterThanOrEqual(80);
  });
});
