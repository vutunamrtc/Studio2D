import fs from 'node:fs';
import path from 'node:path';
import { buildStageHtml } from '../../engines/renderer-2d/index.js';
import { AspectRatioSchema, buildSrt, buildTimeline } from '../../packages/core/index.js';
import { compileMarkdownScript } from '../../packages/director/index.js';

function main(): void {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (cmd !== 'compile' || !args[1]) {
    console.log('Cách dùng: npx tsx apps/studio/cli.ts compile <file.md> [--aspect 9:16|16:9] [--out dir]');
    process.exit(cmd ? 1 : 0);
  }

  const mdPath = path.resolve(process.cwd(), args[1]);
  if (!fs.existsSync(mdPath)) {
    console.error(`Không tìm thấy file kịch bản: ${mdPath}`);
    process.exit(1);
  }

  let aspectOverride: '9:16' | '16:9' | undefined;
  let outDir = path.resolve(process.cwd(), 'workspace', 'exports', path.basename(mdPath, path.extname(mdPath)));

  for (let i = 2; i < args.length; i += 1) {
    if (args[i] === '--aspect' && args[i + 1]) {
      const parsed = AspectRatioSchema.safeParse(args[i + 1]);
      if (parsed.success) aspectOverride = parsed.data;
      i += 1;
    } else if (args[i] === '--out' && args[i + 1]) {
      outDir = path.resolve(process.cwd(), args[i + 1]!);
      i += 1;
    }
  }

  const mdContent = fs.readFileSync(mdPath, 'utf8');
  const compiled = compileMarkdownScript(mdContent);
  if (aspectOverride) {
    compiled.script.aspectRatio = aspectOverride;
  }

  const timeline = buildTimeline(compiled.script);
  const srt = buildSrt(timeline);
  const html = buildStageHtml({
    script: compiled.script,
    characters: compiled.characters,
    timeline,
  });

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'script.json'), JSON.stringify(compiled.script, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'characters.json'), JSON.stringify(compiled.characters, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify(timeline, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'subtitles.srt'), srt, 'utf8');
  fs.writeFileSync(path.join(outDir, 'preview.html'), html, 'utf8');

  console.log(`Đã biên dịch xong (${timeline.width}x${timeline.height}, ${timeline.shots.length} cảnh, ${(timeline.totalDurationMs / 1000).toFixed(1)}s) -> ${outDir}`);
}

main();
