import fs from 'node:fs';
import path from 'node:path';
import { buildStageHtml } from '../../engines/renderer-2d/index.js';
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
import { REMOTION_STUDIO_CONFIG } from '../remotion-studio/remotion.config.js';

function main(): void {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if ((cmd !== 'compile' && cmd !== 'render') || !args[1]) {
    console.log(
      'Cách dùng:\n' +
        '  npx tsx apps/studio/cli.ts compile <file.md> [--aspect 9:16|16:9|1:1] [--theme science-lab] [--out dir]\n' +
        '  npx tsx apps/studio/cli.ts render <file.md> [--engine remotion|2d] [--aspect 9:16|16:9|1:1] [--preset draft-540p|final-1080p] [--out dir]',
    );
    process.exit(cmd ? 1 : 0);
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
  const compiled = compileMarkdownScript(mdContent);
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

main();
