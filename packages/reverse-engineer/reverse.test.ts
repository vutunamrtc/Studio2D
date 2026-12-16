import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileBlueprintToProject, parseAndValidateBlueprint } from '../blueprint/index.js';
import { buildTimeline } from '../core/index.js';
import { compileMarkdownScript } from '../director/index.js';
import { analyzeReferenceVideo, probeReferenceVideo } from './index.js';

const SAMPLE_VIDEO = path.resolve(
  process.cwd(),
  'public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4',
);

describe('Reverse Engineering Pipeline & Backward Compatibility', () => {
  it('probes the reference MP4 accurately via ffprobe', async () => {
    expect(fs.existsSync(SAMPLE_VIDEO)).toBe(true);
    const meta = await probeReferenceVideo(SAMPLE_VIDEO);

    expect(meta.width).toBe(1080);
    expect(meta.height).toBe(1920);
    expect(meta.aspectRatio).toBe('9:16');
    expect(meta.fps).toBeGreaterThanOrEqual(29);
    expect(meta.durationSec).toBeGreaterThan(68);
    expect(meta.audio.present).toBe(true);
  });

  it(
    'runs end-to-end reverse engineering -> valid blueprint -> deterministic Studio2D compile',
    async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio2d-rev-test-'));
      try {
        const result = await analyzeReferenceVideo({
          videoPath: SAMPLE_VIDEO,
          analysisId: 'vitest-run',
          analysisDir: tmpDir,
          urlPrefix: '/analysis/vitest-run',
          config: { maxFrames: 10 },
        });

        expect(result.extraction.frames.length).toBeGreaterThanOrEqual(6);
        expect(fs.existsSync(result.artifactPaths.blueprintPath)).toBe(true);
        expect(fs.existsSync(result.artifactPaths.sceneBreakdownPath)).toBe(true);
        expect(fs.existsSync(result.artifactPaths.assetManifestPath)).toBe(true);

        const parsed = parseAndValidateBlueprint(result.blueprintMarkdown);
        expect(parsed.valid).toBe(true);
        expect(parsed.blueprint!.scenes.length).toBeGreaterThanOrEqual(20);

        const compiled = compileBlueprintToProject(parsed.blueprint!);
        expect(compiled.timeline.shots.length).toBeGreaterThanOrEqual(20);
        expect(compiled.timeline.width).toBe(1080);
        expect(compiled.timeline.height).toBe(1920);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
    30_000,
  );

  it('preserves full backward compatibility with legacy Studio2D markdown scripts', () => {
    const legacyMd = `---
title: Bài giảng ngắn
theme: modern-office
aspectRatio: "9:16"
---

@character host name="Minh" style="bean-cartoon" shirt="#2563EB"

## Shot 1: Giới thiệu
layout: diorama-room
camera: push-in

host (happy): Xin chào các bạn, hôm nay chúng ta cùng tìm hiểu về dòng điện xoay chiều.
`;
    const compiled = compileMarkdownScript(legacyMd);
    expect(compiled.script.shots.length).toBeGreaterThanOrEqual(1);
    const timeline = buildTimeline(compiled.script);
    expect(timeline.totalFrames).toBeGreaterThan(0);
    expect(timeline.shots.length).toBe(compiled.script.shots.length);
  });
});
