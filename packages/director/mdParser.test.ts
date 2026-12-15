import { describe, expect, it } from 'vitest';
import { buildSrt, buildTimeline } from '../core/index.js';
import { compileMarkdownScript } from './mdParser.js';

describe('Markdown Script Compiler & Timeline', () => {
  it('compiles a natural .md script with optional YAML frontmatter into 9:16 or 16:9 storyboard', () => {
    const md = `---
title: Khoan đã, chuyện gì vậy?
aspect: 9:16
style: bean-cartoon
music: lofi
---

## Cảnh 1: Đứng chờ xe buýt
Bối cảnh: road
Camera: zoom-in
Boong (ngac nhien): Khoan đã... sao xe buýt lại chạy qua luôn rồi?
Lan (vui): Tại bạn đứng nhầm bến đó!

## Cảnh 2: Về nhà
Ảnh nền: assets/bg/room.png
Boong (suy nghi): Thôi lần sau nhìn kỹ biển báo vậy.
`;

    const { script, characters } = compileMarkdownScript(md);
    expect(script.title).toBe('Khoan đã, chuyện gì vậy?');
    expect(script.aspectRatio).toBe('9:16');
    expect(script.shots).toHaveLength(2);
    expect(characters).toHaveLength(2);
    expect(characters[0]?.id).toBe('boong');
    expect(characters[1]?.gender).toBe('female');
    expect(script.shots[0]?.lines[0]?.emotion).toBe('surprised');
    expect(script.shots[1]?.background.kind).toBe('image-parallax');

    const tl916 = buildTimeline(script);
    expect(tl916.width).toBe(1080);
    expect(tl916.height).toBe(1920);
    expect(tl916.shots).toHaveLength(2);

    const tl169 = buildTimeline({ ...script, aspectRatio: '16:9' });
    expect(tl169.width).toBe(1920);
    expect(tl169.height).toBe(1080);

    const srt = buildSrt(tl916);
    expect(srt).toContain('Khoan đã... sao xe buýt lại chạy qua luôn rồi?');
  });
});
