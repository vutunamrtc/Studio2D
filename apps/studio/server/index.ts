import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { buildStageHtml } from '../../../engines/renderer-2d/index.js';
import { checkFfmpegAvailable } from '../../../packages/audio/ffmpegMix.js';
import {
  ensureLocalTtsStarted,
  getLocalTtsAuthHeaders,
  getLocalTtsTarget,
} from '../../../packages/audio/localTtsService.js';
import { normalizeVietnameseForTts } from '../../../packages/audio/viNormalizer.js';
import { computeRmsEnvelope } from '../../../packages/audio/wav.js';
import {
  compileBlueprintToProject,
  isVideoBlueprintMarkdown,
  parseAndValidateBlueprint,
  resolveBlueprintAssets,
  serializeBlueprintToMarkdown,
  VideoBlueprintSchema,
} from '../../../packages/blueprint/index.js';
import {
  AspectRatioSchema,
  buildSrt,
  buildTimeline,
  CharacterSchema,
  makeLineKey,
  ScriptSchema,
  THEME_PACK_LIST,
  type AudioLineMeta,
} from '../../../packages/core/index.js';
import { evaluateCriticGate } from '../../../packages/critic/index.js';
import { compileMarkdownScript } from '../../../packages/director/index.js';
import { compareVideos } from '../../../packages/qa-compare/index.js';
import { renderFramesToMp4, renderTimelineHeadlessMp4 } from '../../../packages/render-mp4/index.js';
import {
  analyzeReferenceVideo,
  buildElectricityDioramaBlueprint,
  type ReverseAnalysisConfig,
} from '../../../packages/reverse-engineer/index.js';
import { acquireExportSlot, ExportBusyError, releaseExportSlot } from './renderJobManager.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST?.trim() || '0.0.0.0';
const ROOT_DIR = process.cwd();
const WORKSPACE_DIR = path.resolve(ROOT_DIR, 'workspace');
const PROJECTS_DIR = path.join(WORKSPACE_DIR, 'projects');
const UPLOADS_DIR = path.join(WORKSPACE_DIR, 'uploads');
const EXPORTS_DIR = path.join(WORKSPACE_DIR, 'exports');
const ANALYSIS_DIR = path.resolve(ROOT_DIR, 'analysis');
const PUBLIC_ASSETS_DIR = path.resolve(ROOT_DIR, 'public', 'assets');
const DIST_WEB_DIR = path.resolve(ROOT_DIR, 'dist', 'web');

fs.mkdirSync(PROJECTS_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(EXPORTS_DIR, { recursive: true });
fs.mkdirSync(ANALYSIS_DIR, { recursive: true });

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.avi', '.mkv']);

const ReverseConfigInputSchema = z.object({
  intervalSec: z.number().min(0.5).max(15).optional(),
  sceneSensitivity: z.number().min(0.05).max(0.95).optional(),
  maxFrames: z.number().int().min(4).max(120).optional(),
  enableVisualAnalysis: z.boolean().optional(),
  enableAudioAnalysis: z.boolean().optional(),
  enableCharacterAnalysis: z.boolean().optional(),
  enableMotionAnalysis: z.boolean().optional(),
  styleProfile: z.enum(['auto', 'electricity-diorama', 'generic-25d']).optional(),
});

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_VIDEO_EXTS.has(ext) ? ext : '.mp4';
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48);
    cb(null, `${base || 'video'}_${Date.now()}${safeExt}`);
  },
});

const videoUpload = multer({
  storage: uploadStorage,
  limits: { fileSize: 150 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_VIDEO_EXTS.has(ext)) {
      cb(new Error(`Định dạng video không được hỗ trợ (${ext}). Hỗ trợ: MP4, MOV, WEBM, AVI, MKV.`));
      return;
    }
    cb(null, true);
  },
});

/**
 * Resolves a user-supplied video/file path and strictly confines it within
 * approved project directories (public/assets, workspace, analysis).
 */
function resolveConfinedMediaPath(rawPath: string): string {
  const cleaned = rawPath.trim().replace(/^\/+/, '');
  const candidate = path.resolve(ROOT_DIR, cleaned);
  const allowedRoots = [PUBLIC_ASSETS_DIR, WORKSPACE_DIR, ANALYSIS_DIR];
  const isInside = allowedRoots.some(
    (root) => candidate === root || candidate.startsWith(root + path.sep),
  );
  if (!isInside) {
    throw new Error('Đường dẫn tệp nằm ngoài thư mục được phép (public/assets, workspace, analysis).');
  }
  return candidate;
}

function toPublicUrl(absPath: string): string {
  const rel = path.relative(ROOT_DIR, absPath).split(path.sep).join('/');
  if (rel.startsWith('public/')) {
    return `/${rel.slice('public/'.length)}`;
  }
  return `/${rel}`;
}

function listAvailableVideos(): {
  referenceVideos: Array<{ label: string; path: string; url: string; sizeBytes: number }>;
  renderedVideos: Array<{ label: string; path: string; url: string; sizeBytes: number }>;
} {
  const referenceVideos: Array<{ label: string; path: string; url: string; sizeBytes: number }> = [];
  const renderedVideos: Array<{ label: string; path: string; url: string; sizeBytes: number }> = [];

  const scanDir = (
    dir: string,
    target: Array<{ label: string; path: string; url: string; sizeBytes: number }>,
    prefix: string,
  ) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(full, target, prefix);
      } else if (ALLOWED_VIDEO_EXTS.has(path.extname(entry.name).toLowerCase())) {
        const stat = fs.statSync(full);
        const rel = path.relative(ROOT_DIR, full).split(path.sep).join('/');
        target.push({
          label: `${prefix}${entry.name}`,
          path: rel,
          url: toPublicUrl(full),
          sizeBytes: stat.size,
        });
      }
    }
  };

  scanDir(path.join(PUBLIC_ASSETS_DIR, 'aistudio'), referenceVideos, '[Sample] ');
  scanDir(UPLOADS_DIR, referenceVideos, '[Upload] ');
  scanDir(EXPORTS_DIR, renderedVideos, '[Export] ');
  scanDir(ANALYSIS_DIR, renderedVideos, '[Analysis] ');

  return { referenceVideos, renderedVideos };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64mb' }));
  app.use('/assets/fonts', express.static(path.resolve(ROOT_DIR, 'assets', 'fonts')));
  app.use('/assets/packs', express.static(path.resolve(ROOT_DIR, 'assets', 'packs')));
  app.use('/assets/aistudio', express.static(path.join(PUBLIC_ASSETS_DIR, 'aistudio')));
  app.use('/public/assets', express.static(PUBLIC_ASSETS_DIR));
  app.use('/workspace', express.static(WORKSPACE_DIR));
  app.use('/analysis', express.static(ANALYSIS_DIR));

  app.get('/api/health', async (_req, res) => {
    const { baseUrl } = getLocalTtsTarget();
    let ttsStatus = 'unreachable';
    try {
      const r = await fetch(`${baseUrl}/health`, {
        headers: getLocalTtsAuthHeaders(),
        signal: AbortSignal.timeout(2000),
      });
      if (r.ok) {
        const data = (await r.json()) as { status?: string };
        ttsStatus = data.status ?? 'ok';
      }
    } catch {
      ttsStatus = 'unreachable';
    }
    const ffmpegReady = await checkFfmpegAvailable();
    res.json({ ok: true, engine: 'studio-2.5d', ffmpegReady, ttsStatus, ttsUrl: baseUrl });
  });

  app.get('/api/download/video', (req, res) => {
    try {
      const requested = typeof req.query.path === 'string' && req.query.path.trim()
        ? req.query.path.trim()
        : 'analysis/reconstructed-video.mp4';
      const absPath = resolveConfinedMediaPath(requested);
      const ext = path.extname(absPath).toLowerCase();
      if (!ALLOWED_VIDEO_EXTS.has(ext) || !fs.existsSync(absPath)) {
        res.status(404).json({ error: 'Không tìm thấy tệp video để tải xuống.' });
        return;
      }
      const safeName = path.basename(absPath).replace(/[^a-zA-Z0-9._-]/g, '_');
      res.download(absPath, safeName);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.get('/api/themes', (_req, res) => {
    res.json({ themes: THEME_PACK_LIST });
  });

  // Backward-compatible Markdown compile route (now also auto-detects studio2d-blueprint/1.0!)
  app.post('/api/compile-md', (req, res) => {
    try {
      const body = z
        .object({
          markdown: z.string().min(1),
          aspectRatio: AspectRatioSchema.optional(),
          theme: z.string().optional(),
        })
        .parse(req.body);

      if (isVideoBlueprintMarkdown(body.markdown)) {
        const parsed = parseAndValidateBlueprint(body.markdown);
        if (!parsed.valid || !parsed.blueprint) {
          res.status(400).json({
            error: parsed.errors.map((i) => `${i.code}: ${i.message}`).join(' | '),
            issues: [...parsed.errors, ...parsed.warnings],
          });
          return;
        }
        const compiled = compileBlueprintToProject(parsed.blueprint);
        if (body.aspectRatio) compiled.script.aspectRatio = body.aspectRatio;
        if (body.theme) compiled.script.theme = body.theme;
        const timeline = buildTimeline(compiled.script);
        const srt = buildSrt(timeline);
        const critic = evaluateCriticGate({
          script: compiled.script,
          characters: compiled.characters,
          timeline,
        });
        res.json({
          mode: 'blueprint',
          blueprint: parsed.blueprint,
          script: compiled.script,
          characters: compiled.characters,
          timeline,
          srt,
          critic,
        });
        return;
      }

      const compiled = compileMarkdownScript(body.markdown);
      if (body.aspectRatio) {
        compiled.script.aspectRatio = body.aspectRatio;
      }
      if (body.theme) {
        compiled.script.theme = body.theme;
      }
      const timeline = buildTimeline(compiled.script);
      const srt = buildSrt(timeline);
      const critic = evaluateCriticGate({
        script: compiled.script,
        characters: compiled.characters,
        timeline,
      });
      res.json({
        mode: 'legacy-script',
        script: compiled.script,
        characters: compiled.characters,
        timeline,
        srt,
        critic,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // =========================================================================
  // WORKFLOW A: VIDEO REVERSE ENGINEERING ENDPOINTS
  // =========================================================================

  app.get('/api/reverse/samples', (_req, res) => {
    res.json(listAvailableVideos());
  });

  app.post('/api/reverse/upload', videoUpload.single('video'), (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Vui lòng chọn tệp video để tải lên.' });
        return;
      }
      const rel = path.relative(ROOT_DIR, req.file.path).split(path.sep).join('/');
      res.json({
        ok: true,
        file: {
          label: `[Upload] ${req.file.filename}`,
          path: rel,
          url: toPublicUrl(req.file.path),
          sizeBytes: req.file.size,
        },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.post('/api/reverse/analyze', async (req, res) => {
    try {
      const body = z
        .object({
          videoPath: z.string().min(1),
          config: ReverseConfigInputSchema.optional(),
        })
        .parse(req.body);

      const safeVideoPath = resolveConfinedMediaPath(body.videoPath);
      if (!fs.existsSync(safeVideoPath)) {
        res.status(404).json({ error: `Không tìm thấy video tại: ${body.videoPath}` });
        return;
      }

      const result = await analyzeReferenceVideo({
        videoPath: safeVideoPath,
        analysisId: `rev-${Date.now()}`,
        analysisDir: ANALYSIS_DIR,
        urlPrefix: '/analysis',
        config: body.config as ReverseAnalysisConfig | undefined,
      });

      // Also persist latest blueprint at workspace root /video-blueprint.md
      fs.writeFileSync(path.join(ROOT_DIR, 'video-blueprint.md'), result.blueprintMarkdown, 'utf8');

      res.json({
        ok: true,
        ...result,
        artifactUrls: {
          blueprintMd: '/analysis/video-blueprint.md',
          sceneBreakdownJson: '/analysis/scene-breakdown.json',
          assetManifestJson: '/analysis/asset-manifest.json',
          analysisReportMd: '/analysis/analysis-report.md',
          contactSheetJpg: result.extraction.contactSheetUrl ?? undefined,
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.post('/api/reverse/update-breakdown', (req, res) => {
    try {
      const body = z
        .object({
          blueprint: VideoBlueprintSchema,
        })
        .parse(req.body);

      const markdown = serializeBlueprintToMarkdown(body.blueprint);
      fs.mkdirSync(ANALYSIS_DIR, { recursive: true });
      fs.writeFileSync(path.join(ANALYSIS_DIR, 'video-blueprint.md'), markdown, 'utf8');
      fs.writeFileSync(path.join(ROOT_DIR, 'video-blueprint.md'), markdown, 'utf8');
      fs.writeFileSync(
        path.join(ANALYSIS_DIR, 'scene-breakdown.json'),
        JSON.stringify(
          {
            updatedAt: new Date().toISOString(),
            metadata: body.blueprint.metadata,
            scenes: body.blueprint.scenes,
          },
          null,
          2,
        ),
        'utf8',
      );
      res.json({ ok: true, blueprint: body.blueprint, blueprintMarkdown: markdown });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // =========================================================================
  // WORKFLOW B: VIDEO BLUEPRINT FORWARD RENDERING & ASSET RESOLUTION
  // =========================================================================

  app.get('/api/blueprint/default', (_req, res) => {
    try {
      const rootBpPath = path.join(ROOT_DIR, 'video-blueprint.md');
      if (fs.existsSync(rootBpPath)) {
        const markdown = fs.readFileSync(rootBpPath, 'utf8');
        res.json({ ok: true, source: 'video-blueprint.md', markdown });
        return;
      }
      const fallbackBp = buildElectricityDioramaBlueprint(
        {
          filePath: 'public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4',
          fileName: 'How_You_Invented_Electricity_4cd85ad4.mp4',
          fileSizeBytes: 7_300_000,
          formatName: 'mov,mp4,m4a,3gp,3g2,mj2',
          durationSec: 69.53,
          width: 1080,
          height: 1920,
          aspectRatio: '9:16',
          rawAspectRatio: '9:16',
          fps: 30,
          totalFrames: 2086,
          videoCodec: 'av1',
          bitrateBps: 840_000,
          audio: {
            present: true,
            codec: 'aac',
            sampleRate: 44100,
            channels: 2,
            durationSec: 69.53,
            bitrateBps: 128_000,
          },
        },
        {
          hasAudio: true,
          extractedWavPath: null,
          extractedWavUrl: null,
          meanVolumeDb: -16,
          maxVolumeDb: -1,
          silenceIntervals: [],
          energyTimeline: [],
          segments: [],
          hasVoiceOver: true,
          hasBackgroundMusic: true,
          hasSfx: true,
        },
      );
      const markdown = serializeBlueprintToMarkdown(fallbackBp);
      res.json({ ok: true, source: 'built-in-electricity-blueprint', markdown });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.post('/api/blueprint/parse', (req, res) => {
    try {
      const body = z
        .object({
          markdown: z.string().min(1),
          assetOverrides: z.record(z.string(), z.string()).optional(),
          confirmMissing: z.boolean().optional(),
        })
        .parse(req.body);

      const parsed = parseAndValidateBlueprint(body.markdown);
      if (!parsed.valid || !parsed.blueprint) {
        res.json({
          ok: false,
          valid: false,
          issues: [...parsed.errors, ...parsed.warnings],
          assetResolution: null,
          compiled: null,
        });
        return;
      }

      const assetResolution = resolveBlueprintAssets(parsed.blueprint, {
        projectRoot: ROOT_DIR,
        overrides: body.assetOverrides,
      });

      const blockedByMissingAssets =
        parsed.blueprint.validationRules.requireAssetResolution &&
        !assetResolution.allRequiredResolved &&
        !(body.confirmMissing ?? false);

      const compiled = compileBlueprintToProject(parsed.blueprint, {
        assetOverrides: body.assetOverrides,
      });

      const critic = evaluateCriticGate({
        script: compiled.script,
        characters: compiled.characters,
        timeline: compiled.timeline,
      });

      res.json({
        ok: true,
        valid: true,
        issues: [...parsed.errors, ...parsed.warnings],
        blueprint: parsed.blueprint,
        assetResolution,
        compiled: {
          script: compiled.script,
          characters: compiled.characters,
          timeline: compiled.timeline,
          srt: compiled.srt,
          critic,
          blockedByMissingAssets,
        },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // =========================================================================
  // REAL MP4 EXPORT (WEBGL2 FRAMES OR DETERMINISTIC HEADLESS 2.5D RENDER)
  // =========================================================================

  app.post('/api/render/mp4', async (req, res) => {
    const jobId = `mp4-${Date.now()}`;
    try {
      const body = z
        .object({
          projectId: z.string().min(1).default('reconstructed-video'),
          mode: z.enum(['frames', 'headless']).default('headless'),
          script: ScriptSchema,
          characters: z.array(CharacterSchema),
          frameDataUrls: z.array(z.string()).optional(),
          fps: z.number().min(1).max(60).optional(),
          width: z.number().int().min(160).max(1920).optional(),
          height: z.number().int().min(160).max(1920).optional(),
          audioSourcePath: z.string().optional(),
        })
        .parse(req.body);

      acquireExportSlot({ jobId, projectId: body.projectId, kind: 'ffmpeg' });

      const safeId = body.projectId.replace(/[^a-z0-9-_]/gi, '-').slice(0, 64) || 'export';
      const outDir = path.join(EXPORTS_DIR, safeId);
      fs.mkdirSync(outDir, { recursive: true });
      const outMp4Path = path.join(outDir, `${safeId}_${Date.now()}.mp4`);

      let safeAudioPath: string | undefined;
      if (body.audioSourcePath && body.audioSourcePath.trim()) {
        const resolved = resolveConfinedMediaPath(body.audioSourcePath);
        if (fs.existsSync(resolved)) safeAudioPath = resolved;
      }

      const timeline = buildTimeline(body.script);

      if (body.mode === 'frames' && body.frameDataUrls && body.frameDataUrls.length > 0) {
        const outW = body.width ?? (timeline.aspectRatio === '9:16' ? 540 : timeline.aspectRatio === '1:1' ? 720 : 960);
        const outH = body.height ?? (timeline.aspectRatio === '9:16' ? 960 : timeline.aspectRatio === '1:1' ? 720 : 540);
        const result = await renderFramesToMp4({
          frameDataUrls: body.frameDataUrls,
          fps: body.fps ?? 10,
          width: outW,
          height: outH,
          outMp4Path,
          audioSourcePath: safeAudioPath,
        });
        const rel = path.relative(ROOT_DIR, result.mp4Path).split(path.sep).join('/');
        res.json({
          ok: true,
          mode: 'frames',
          mp4Path: rel,
          mp4Url: toPublicUrl(result.mp4Path),
          frameCount: result.frameCount,
          durationSec: timeline.totalDurationMs / 1000,
        });
        return;
      }

      const result = await renderTimelineHeadlessMp4({
        script: body.script,
        characters: body.characters,
        timeline,
        outMp4Path,
        renderWidth: body.width,
        renderHeight: body.height,
        renderFps: body.fps ?? 15,
        audioSourcePath: safeAudioPath,
      });

      const rel = path.relative(ROOT_DIR, result.mp4Path).split(path.sep).join('/');
      res.json({
        ok: true,
        mode: 'headless',
        mp4Path: rel,
        mp4Url: toPublicUrl(result.mp4Path),
        width: result.width,
        height: result.height,
        fps: result.fps,
        durationSec: result.durationSec,
      });
    } catch (err) {
      if (err instanceof ExportBusyError) {
        res.status(err.statusCode).json({ error: err.message, activeJobs: err.activeJobs });
        return;
      }
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      releaseExportSlot(jobId);
    }
  });

  // =========================================================================
  // PHASE 8: VISUAL COMPARISON & RECONSTRUCTION QA
  // =========================================================================

  app.post('/api/qa/compare', async (req, res) => {
    try {
      const body = z
        .object({
          referenceVideoPath: z.string().min(1),
          generatedVideoPath: z.string().min(1),
          sampleCount: z.number().int().min(3).max(20).optional(),
        })
        .parse(req.body);

      const safeRef = resolveConfinedMediaPath(body.referenceVideoPath);
      const safeGen = resolveConfinedMediaPath(body.generatedVideoPath);

      if (!fs.existsSync(safeRef)) {
        res.status(404).json({ error: `Không tìm thấy video gốc: ${body.referenceVideoPath}` });
        return;
      }
      if (!fs.existsSync(safeGen)) {
        res.status(404).json({ error: `Không tìm thấy video tái tạo: ${body.generatedVideoPath}` });
        return;
      }

      const qaOutDir = path.join(ANALYSIS_DIR, 'qa-compare');
      const count = body.sampleCount ?? 11;
      const sampleTimestampsSec = Array.from({ length: count }, (_, idx) =>
        Number((((idx + 0.5) / count) * 68.5).toFixed(2)),
      );

      const report = await compareVideos({
        referenceVideoPath: safeRef,
        generatedVideoPath: safeGen,
        outputDir: qaOutDir,
        urlPrefix: '/analysis/qa-compare',
        sampleTimestampsSec,
      });

      // Mirror markdown report directly at /analysis/reconstruction-comparison.md
      fs.writeFileSync(path.join(ANALYSIS_DIR, 'reconstruction-comparison.md'), report.reportMarkdown, 'utf8');

      res.json({
        ok: true,
        report: {
          ...report,
          reportUrl: '/analysis/reconstruction-comparison.md',
        },
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // =========================================================================
  // EXISTING STUDIO ENDPOINTS (CRITIC, 2D HTML PREVIEW, VIETNAMESE TTS)
  // =========================================================================

  app.post('/api/critic', (req, res) => {
    try {
      const body = z
        .object({
          script: ScriptSchema,
          characters: z.array(CharacterSchema),
          audioMap: z.record(z.string(), z.any()).optional(),
        })
        .parse(req.body);
      const timeline = buildTimeline(body.script, (body.audioMap ?? {}) as Record<string, AudioLineMeta>);
      const report = evaluateCriticGate({
        script: body.script,
        characters: body.characters,
        timeline,
        audioMap: (body.audioMap ?? {}) as Record<string, AudioLineMeta>,
      });
      res.json(report);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.post('/api/preview-html', (req, res) => {
    try {
      const body = z
        .object({
          script: ScriptSchema,
          characters: z.array(CharacterSchema),
          audioMap: z.record(z.string(), z.any()).optional(),
          initialMs: z.number().optional(),
        })
        .parse(req.body);
      const timeline = buildTimeline(body.script, (body.audioMap ?? {}) as Record<string, AudioLineMeta>);
      const html = buildStageHtml(
        { script: body.script, characters: body.characters, timeline },
        { initialMs: body.initialMs ?? 0 },
      );
      res.type('text/html').send(html);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.post('/api/tts/synthesize-script', async (req, res) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const body = z
        .object({
          projectId: z.string().min(1).default('default-project'),
          script: ScriptSchema,
          characters: z.array(CharacterSchema),
        })
        .parse(req.body);

      const { baseUrl } = getLocalTtsTarget();
      const safeProjectId = body.projectId.replace(/[^a-z0-9-_]/gi, '-');
      const audioDir = path.join(PROJECTS_DIR, safeProjectId, 'audio');
      fs.mkdirSync(audioDir, { recursive: true });

      const charVoiceMap = new Map(body.characters.map((c) => [c.id, c.voice]));
      const audioMap: Record<string, AudioLineMeta> = {};

      for (const shot of body.script.shots) {
        for (let idx = 0; idx < shot.lines.length; idx += 1) {
          const line = shot.lines[idx]!;
          const key = makeLineKey(shot.id, idx);
          const normalized = normalizeVietnameseForTts(line.text);
          const voice = charVoiceMap.get(line.speaker) || 'default';

          const upstream = await fetch(`${baseUrl}/synthesize`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...getLocalTtsAuthHeaders(),
            },
            body: JSON.stringify({
              text: normalized,
              voice: voice === 'auto' ? 'default' : voice,
              speed: 1.0,
              return_format: 'json',
            }),
            signal: controller.signal,
          });

          if (!upstream.ok) {
            const detail = await upstream.text().catch(() => '');
            throw new Error(`TTS lỗi HTTP ${upstream.status}: ${detail.slice(0, 160)}`);
          }

          const json = (await upstream.json()) as { audio_base64?: string };
          if (!json.audio_base64) {
            throw new Error(`Thiếu audio_base64 tại ${key}`);
          }

          const wavBuf = Buffer.from(json.audio_base64, 'base64');
          const wavPath = path.join(audioDir, `${key}.wav`);
          fs.writeFileSync(wavPath, wavBuf);

          const { info: wavInfo, envelope } = computeRmsEnvelope(wavBuf, 40);
          audioMap[key] = {
            key,
            shotId: shot.id,
            lineIndex: idx,
            wavPath,
            audioUrl: `/workspace/projects/${safeProjectId}/audio/${key}.wav`,
            durationMs: wavInfo.durationMs,
            envelope,
            envelopeWindowMs: 40,
          };
        }
      }

      const timeline = buildTimeline(body.script, audioMap);
      const srt = buildSrt(timeline);
      res.json({ audioMap, timeline, srt });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Mount Vite middlewares in dev mode or serve compiled dist/web in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(DIST_WEB_DIR, 'index.html'));
  if (isProd) {
    app.use(express.static(DIST_WEB_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_WEB_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(ROOT_DIR, 'vite.config.ts'),
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Studio 2.5D đang chạy tại http://${HOST}:${PORT}`);
    void ensureLocalTtsStarted();
  });
}

void startServer();
