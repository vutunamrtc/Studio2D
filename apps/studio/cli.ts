import fs from 'node:fs';
import path from 'node:path';
import { buildStageHtml } from '../../engines/renderer-2d/index.js';
import {
  compileBlueprintToProject,
  isVideoBlueprintMarkdown,
  parseAndValidateBlueprint,
  resolveBlueprintAssets,
} from '../../packages/blueprint/index.js';
import {
  AspectRatioSchema,
  buildSrt,
  buildTimeline,
  ExportPresetSchema,
  type AspectRatio,
  type ExportPreset,
} from '../../packages/core/index.js';
import { evaluateCriticGate, getContactSheetKeyframes } from '../../packages/critic/index.js';
import { compileMarkdownScript } from '../../packages/director/index.js';
import { compareVideos } from '../../packages/qa-compare/index.js';
import { renderStage3DWithHeadlessBrowser, renderTimelineHeadlessMp4 } from '../../packages/render-mp4/index.js';
import { analyzeReferenceVideo } from '../../packages/reverse-engineer/index.js';
import { REMOTION_STUDIO_CONFIG } from '../remotion-studio/remotion.config.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (
    (cmd !== 'compile' && cmd !== 'render' && cmd !== 'reverse' && cmd !== 'blueprint') ||
    !args[1]
  ) {
    console.log(
      'Cách dùng:\n' +
        '  npx tsx apps/studio/cli.ts compile <file.md> [--aspect 9:16|16:9|1:1] [--theme warm-diorama] [--out dir]\n' +
        '  npx tsx apps/studio/cli.ts render <file.md> [--engine remotion|2d] [--aspect 9:16|16:9|1:1] [--preset draft-540p|final-1080p] [--out dir]\n' +
        '  npx tsx apps/studio/cli.ts reverse <video.mp4> [--out analysis]\n' +
        '  npx tsx apps/studio/cli.ts blueprint <video-blueprint.md> [--render-mp4] [--audio ref.mp4] [--compare ref.mp4] [--out analysis]',
    );
    process.exit(cmd ? 1 : 0);
  }

  if (cmd === 'reverse') {
    const videoPath = path.resolve(process.cwd(), args[1]);
    if (!fs.existsSync(videoPath)) {
      console.error(`Không tìm thấy video: ${videoPath}`);
      process.exit(1);
    }
    let outDir = path.resolve(process.cwd(), 'analysis');
    for (let i = 2; i < args.length; i += 1) {
      if (args[i] === '--out' && args[i + 1]) {
        outDir = path.resolve(process.cwd(), args[i + 1]!);
        i += 1;
      }
    }
    const result = await analyzeReferenceVideo({
      videoPath,
      analysisId: `cli-${Date.now()}`,
      analysisDir: outDir,
      urlPrefix: '/analysis',
    });
    fs.writeFileSync(path.resolve(process.cwd(), 'video-blueprint.md'), result.blueprintMarkdown, 'utf8');
    console.log(
      `[Studio Reverse CLI] Hoàn tất (${result.metadata.width}x${result.metadata.height} · ${result.metadata.durationSec.toFixed(2)}s · ${result.blueprint.scenes.length} scenes · ${result.extraction.frameCount} frames) -> ${outDir}`,
    );
    return;
  }

  if (cmd === 'blueprint') {
    const bpPath = path.resolve(process.cwd(), args[1]);
    if (!fs.existsSync(bpPath)) {
      console.error(`Không tìm thấy file blueprint: ${bpPath}`);
      process.exit(1);
    }
    let outDir = path.resolve(process.cwd(), 'analysis');
    let renderMp4 = false;
    let audioPath: string | undefined;
    let compareRefPath: string | undefined;
    let forceCpu = false;

    for (let i = 2; i < args.length; i += 1) {
      if (args[i] === '--out' && args[i + 1]) {
        outDir = path.resolve(process.cwd(), args[i + 1]!);
        i += 1;
      } else if (args[i] === '--render-mp4') {
        renderMp4 = true;
      } else if (args[i] === '--cpu') {
        forceCpu = true;
      } else if (args[i] === '--audio' && args[i + 1]) {
        audioPath = path.resolve(process.cwd(), args[i + 1]!);
        i += 1;
      } else if (args[i] === '--compare' && args[i + 1]) {
        compareRefPath = path.resolve(process.cwd(), args[i + 1]!);
        i += 1;
      }
    }

    const mdContent = fs.readFileSync(bpPath, 'utf8');
    const parsed = parseAndValidateBlueprint(mdContent);
    if (!parsed.valid || !parsed.blueprint) {
      console.error('Blueprint không hợp lệ:');
      for (const issue of [...parsed.errors, ...parsed.warnings]) {
        console.error(`  [${issue.severity.toUpperCase()}] ${issue.code} (${issue.section}): ${issue.message}`);
      }
      process.exit(1);
    }

    const assetResolution = resolveBlueprintAssets(parsed.blueprint, { projectRoot: process.cwd() });
    const compiled = compileBlueprintToProject(parsed.blueprint);
    const critic = evaluateCriticGate({
      script: compiled.script,
      characters: compiled.characters,
      timeline: compiled.timeline,
    });

    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'compiled-script.json'), JSON.stringify(compiled.script, null, 2), 'utf8');
    fs.writeFileSync(path.join(outDir, 'compiled-timeline.json'), JSON.stringify(compiled.timeline, null, 2), 'utf8');
    fs.writeFileSync(path.join(outDir, 'compiled-subtitles.srt'), compiled.srt, 'utf8');

    console.log(
      `[Studio Blueprint CLI] Compiled ${compiled.timeline.shots.length} scenes · ${(compiled.timeline.totalDurationMs / 1000).toFixed(2)}s · Assets ${assetResolution.resolvedCount}/${assetResolution.entries.length} · Gate ${critic.score}/100`,
    );

    if (renderMp4) {
      const mp4Path = path.join(outDir, 'reconstructed-video.mp4');
      const t0 = Date.now();
      let rendered: { mp4Path: string; width: number; height: number; durationSec: number };
      if (!forceCpu) {
        try {
          rendered = await renderStage3DWithHeadlessBrowser({
            script: compiled.script,
            characters: compiled.characters,
            timeline: compiled.timeline,
            outMp4Path: mp4Path,
            audioSourcePath: audioPath,
            onProgress: (f, total) => {
              if (f === 1 || f % 300 === 0 || f === total) {
                console.log(`[Stage3D Headless] Frame ${f}/${total}`);
              }
            },
          });
        } catch (err) {
          console.warn(`[Stage3D Headless] Lỗi (${err instanceof Error ? err.message : String(err)}), chuyển sang CPU fallback...`);
          rendered = await renderTimelineHeadlessMp4({
            script: compiled.script,
            characters: compiled.characters,
            timeline: compiled.timeline,
            outMp4Path: mp4Path,
            audioSourcePath: audioPath,
          });
        }
      } else {
        rendered = await renderTimelineHeadlessMp4({
          script: compiled.script,
          characters: compiled.characters,
          timeline: compiled.timeline,
          outMp4Path: mp4Path,
          audioSourcePath: audioPath,
        });
      }
      const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(
        `[Studio Blueprint CLI] Rendered MP4 (${rendered.width}x${rendered.height} · ${rendered.durationSec.toFixed(2)}s · ${elapsedSec}s) -> ${rendered.mp4Path}`,
      );

      if (compareRefPath && fs.existsSync(compareRefPath)) {
        const qaDir = path.join(outDir, 'qa-compare');
        const qa = await compareVideos({
          referenceVideoPath: compareRefPath,
          generatedVideoPath: rendered.mp4Path,
          outputDir: qaDir,
          urlPrefix: '/analysis/qa-compare',
        });
        fs.writeFileSync(path.join(outDir, 'reconstruction-comparison.md'), qa.reportMarkdown, 'utf8');
        console.log(
          `[Studio QA CLI] Comparison complete: SSIM=${qa.metrics.meanSsim.toFixed(3)} · Color=${qa.metrics.meanColorSimilarity.toFixed(3)} · Similarity=${qa.metrics.overallSimilarityPct}% -> ${path.join(outDir, 'reconstruction-comparison.md')}`,
        );
      }
    }
    return;
  }

  const mdPath = path.resolve(process.cwd(), args[1]);
  if (!fs.existsSync(mdPath)) {
    console.error(`Không tìm thấy file kịch bản: ${mdPath}`);
    process.exit(1);
  }

  let aspectOverride: AspectRatio | undefined;
  let preset: ExportPreset = 'final-1080p';
  let engine: 'remotion' | '2d' = cmd === 'render' ? 'remotion' : '2d';
  let themeOverride: string | undefined;
  let outDir = path.resolve(process.cwd(), 'workspace', 'exports', path.basename(mdPath, path.extname(mdPath)));

  for (let i = 2; i < args.length; i += 1) {
    if (args[i] === '--aspect' && args[i + 1]) {
      const parsed = AspectRatioSchema.safeParse(args[i + 1]);
      if (parsed.success) aspectOverride = parsed.data;
      i += 1;
    } else if (args[i] === '--preset' && args[i + 1]) {
      const parsed = ExportPresetSchema.safeParse(args[i + 1]);
      if (parsed.success) preset = parsed.data;
      i += 1;
    } else if (args[i] === '--engine' && args[i + 1]) {
      engine = args[i + 1] === '2d' ? '2d' : 'remotion';
      i += 1;
    } else if (args[i] === '--theme' && args[i + 1]) {
      themeOverride = args[i + 1]!.trim();
      i += 1;
    } else if (args[i] === '--out' && args[i + 1]) {
      outDir = path.resolve(process.cwd(), args[i + 1]!);
      i += 1;
    }
  }

  const mdContent = fs.readFileSync(mdPath, 'utf8');
  let compiled: { script: ReturnType<typeof compileMarkdownScript>['script']; characters: ReturnType<typeof compileMarkdownScript>['characters'] };
  if (isVideoBlueprintMarkdown(mdContent)) {
    const parsed = parseAndValidateBlueprint(mdContent);
    if (!parsed.valid || !parsed.blueprint) {
      console.error('Blueprint không hợp lệ.');
      process.exit(1);
    }
    compiled = compileBlueprintToProject(parsed.blueprint);
  } else {
    compiled = compileMarkdownScript(mdContent);
  }
  if (aspectOverride) compiled.script.aspectRatio = aspectOverride;
  if (themeOverride) compiled.script.theme = themeOverride;

  const timeline = buildTimeline(compiled.script, {}, { preset });
  const srt = buildSrt(timeline);
  const critic = evaluateCriticGate({
    script: compiled.script,
    characters: compiled.characters,
    timeline,
  });
  const keyframes = getContactSheetKeyframes(timeline);

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'script.json'), JSON.stringify(compiled.script, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'characters.json'), JSON.stringify(compiled.characters, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify(timeline, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'subtitles.srt'), srt, 'utf8');
  fs.writeFileSync(path.join(outDir, 'critic-report.json'), JSON.stringify(critic, null, 2), 'utf8');
  fs.writeFileSync(
    path.join(outDir, 'render-manifest.json'),
    JSON.stringify(
      {
        engine,
        preset,
        remotionConfig: REMOTION_STUDIO_CONFIG,
        contactSheetKeyframes: keyframes,
        criticPassed: critic.passed,
      },
      null,
      2,
    ),
    'utf8',
  );

  if (engine === '2d') {
    const html = buildStageHtml({
      script: compiled.script,
      characters: compiled.characters,
      timeline,
    });
    fs.writeFileSync(path.join(outDir, 'preview.html'), html, 'utf8');
  }

  console.log(
    `[Studio 2.5D CLI] Hoàn tất (${engine} · ${timeline.width}×${timeline.height} · ${timeline.shots.length} cảnh · ${(timeline.totalDurationMs / 1000).toFixed(1)}s · Gate ${critic.score}/100) -> ${outDir}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
