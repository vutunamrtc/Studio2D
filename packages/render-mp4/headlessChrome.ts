import { spawn, type ChildProcess } from 'node:child_process';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Character, Script, Timeline } from '../core/index.js';
import { getFfmpegBinSafe } from '../reverse-engineer/probe.js';

export function findBrowserExecutable(): string | null {
  const candidates = [
    process.env.CHROME_PATH?.trim(),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter((p): p is string => Boolean(p));

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  private constructor(ws: WebSocket) {
    this.ws = ws;
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data)) as { id?: number; result?: unknown; error?: { message?: string } };
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message || 'CDP error'));
        else p.resolve(msg.result);
      }
    });
  }

  static async connect(wsUrl: string): Promise<CdpClient> {
    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', () => reject(new Error('Không kết nối được CDP WebSocket')));
    });
    return new CdpClient(ws);
  }

  async send(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const id = this.nextId;
    this.nextId += 1;
    return await new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate<T>(expression: string): Promise<T> {
    const res = (await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })) as { result?: { value?: T }; exceptionDetails?: { text?: string } };
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Runtime.evaluate exception');
    }
    return res.result?.value as T;
  }

  close(): void {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

export async function renderStage3DWithHeadlessBrowser(params: {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  outMp4Path: string;
  audioSourcePath?: string;
  width?: number;
  height?: number;
  onProgress?: (frame: number, totalFrames: number) => void;
}): Promise<{ mp4Path: string; width: number; height: number; fps: number; durationSec: number; engine: 'stage3d-headless' }> {
  const browserBin = findBrowserExecutable();
  if (!browserBin) {
    throw new Error('Không tìm thấy Chrome hoặc Edge trên hệ thống.');
  }

  const { script, characters, timeline, outMp4Path } = params;
  const width = params.width ?? timeline.width;
  const height = params.height ?? timeline.height;
  const fps = timeline.fps || 30;
  const totalFrames = Math.max(1, timeline.totalFrames);
  const durationSec = Math.max(0.5, timeline.totalDurationMs / 1000);

  const app = express();
  app.use('/assets/fonts', express.static(path.resolve(process.cwd(), 'assets', 'fonts')));
  app.get('/api/headless-job', (_req, res) => {
    res.json({ script, characters, timeline: { ...timeline, width, height } });
  });

  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    configFile: path.resolve(process.cwd(), 'vite.config.ts'),
    server: { middlewareMode: true, hmr: false },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const port = (server.address() as AddressInfo).port;
  const targetUrl = `http://127.0.0.1:${port}/?headless=1`;

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio2d-chrome-'));
  let browserProc: ChildProcess | null = null;
  let cdp: CdpClient | null = null;

  try {
    browserProc = spawn(
      browserBin,
      [
        '--headless=new',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        `--window-size=${width},${height}`,
        targetUrl,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );

    const devToolsPort = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chrome DevTools startup timeout')), 15_000);
      let errBuf = '';
      browserProc!.stderr?.on('data', (chunk: Buffer) => {
        errBuf += chunk.toString('utf8');
        const m = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(errBuf);
        if (m) {
          clearTimeout(timer);
          resolve(Number(m[1]));
        }
      });
      browserProc!.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Browser exited early (${code}): ${errBuf.slice(-300)}`));
      });
    });

    const pagesRes = await fetch(`http://127.0.0.1:${devToolsPort}/json/list`);
    const pages = (await pagesRes.json()) as Array<{ type: string; webSocketDebuggerUrl?: string }>;
    const pageTarget = pages.find((p) => p.type === 'page' && p.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Không tìm thấy target page trong Chrome DevTools.');
    }

    cdp = await CdpClient.connect(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Chờ Stage3D + fonts sẵn sàng
    for (let i = 0; i < 60; i += 1) {
      const ready = await cdp.evaluate<boolean>('Boolean(window.__STAGE_READY__ && window.__CAPTURE_FRAME__)');
      if (ready) break;
      await new Promise((r) => setTimeout(r, 250));
    }

    fs.mkdirSync(path.dirname(outMp4Path), { recursive: true });
    const ffmpegArgs: string[] = [
      '-y',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-r',
      String(fps),
      '-i',
      'pipe:0',
    ];
    if (params.audioSourcePath && fs.existsSync(params.audioSourcePath)) {
      ffmpegArgs.push('-i', params.audioSourcePath, '-map', '0:v:0', '-map', '1:a:0?');
    } else {
      ffmpegArgs.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100', '-map', '0:v:0', '-map', '1:a:0');
    }
    ffmpegArgs.push(
      '-vf',
      'format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '17',
      '-b:v',
      '6500k',
      '-maxrate',
      '8000k',
      '-bufsize',
      '12000k',
      '-r',
      String(fps),
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-t',
      durationSec.toFixed(3),
      '-movflags',
      '+faststart',
      outMp4Path,
    );

    await new Promise<void>((resolve, reject) => {
      const ff = spawn(getFfmpegBinSafe(), ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      let ffErr = '';
      let closed = false;
      ff.stderr.on('data', (c: Buffer) => {
        ffErr += c.toString('utf8');
      });
      ff.stdin.on('error', () => {
        closed = true;
      });
      ff.on('error', reject);
      ff.on('close', (code) => {
        closed = true;
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg stage3d encode failed (${code}): ${ffErr.slice(-400)}`));
      });

      const pump = async () => {
        for (let f = 0; f < totalFrames; f += 1) {
          if (closed || ff.killed || ff.exitCode !== null) break;
          const dataUrl = await cdp!.evaluate<string | null>(`window.__CAPTURE_FRAME__(${f}, ${width}, ${height})`);
          if (!dataUrl) {
            throw new Error(`Không chụp được frame ${f} từ Stage3D.`);
          }
          const comma = dataUrl.indexOf(',');
          const buf = Buffer.from(dataUrl.slice(comma + 1), 'base64');
          const ok = ff.stdin.write(buf);
          if (!ok) {
            await new Promise<void>((r) => ff.stdin.once('drain', r));
          }
          params.onProgress?.(f + 1, totalFrames);
        }
        if (!closed && !ff.stdin.writableEnded) {
          ff.stdin.end();
        }
      };

      pump().catch((err) => {
        ff.kill();
        reject(err);
      });
    });

    return {
      mp4Path: outMp4Path,
      width,
      height,
      fps,
      durationSec,
      engine: 'stage3d-headless',
    };
  } finally {
    cdp?.close();
    if (browserProc && !browserProc.killed) {
      browserProc.kill();
      await new Promise((r) => setTimeout(r, 350));
    }
    await vite.close().catch(() => {});
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    } catch {
      // Ignore Windows file lock on temp profile dir
    }
  }
}
