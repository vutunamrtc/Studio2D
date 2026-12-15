import 'dotenv/config';
import express from 'express';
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
  AspectRatioSchema,
  buildSrt,
  buildTimeline,
  CharacterSchema,
  makeLineKey,
  ScriptSchema,
  type AudioLineMeta,
} from '../../../packages/core/index.js';
import { compileMarkdownScript } from '../../../packages/director/index.js';

const PORT = Number(process.env.PORT || 3100);
const HOST = process.env.HOST?.trim() || '127.0.0.1';
const WORKSPACE_DIR = path.resolve(process.cwd(), 'workspace');
const PROJECTS_DIR = path.join(WORKSPACE_DIR, 'projects');

fs.mkdirSync(PROJECTS_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: '16mb' }));
app.use('/assets/fonts', express.static(path.resolve(process.cwd(), 'assets', 'fonts')));
app.use('/workspace', express.static(WORKSPACE_DIR));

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
  res.json({ ok: true, ffmpegReady, ttsStatus, ttsUrl: baseUrl });
});

app.post('/api/compile-md', (req, res) => {
  try {
    const body = z
      .object({
        markdown: z.string().min(1),
        aspectRatio: AspectRatioSchema.optional(),
      })
      .parse(req.body);
    const compiled = compileMarkdownScript(body.markdown);
    if (body.aspectRatio) {
      compiled.script.aspectRatio = body.aspectRatio;
    }
    const timeline = buildTimeline(compiled.script);
    const srt = buildSrt(timeline);
    res.json({
      script: compiled.script,
      characters: compiled.characters,
      timeline,
      srt,
    });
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
    const audioDir = path.join(PROJECTS_DIR, body.projectId.replace(/[^a-z0-9-_]/gi, '-'), 'audio');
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

app.get('/', (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), 'apps', 'studio', 'web', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Studio2D đang chạy tại http://${HOST}:${PORT}`);
  void ensureLocalTtsStarted();
});
