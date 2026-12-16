import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { promisify } from 'node:util';
import type { AspectRatio } from '../core/index.js';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

export const SUPPORTED_VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.webm', '.avi', '.mkv']);

export interface VideoMetadata {
  filePath: string;
  fileName: string;
  fileSizeBytes: number;
  formatName: string;
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  totalFrames: number;
  videoCodec: string;
  bitrateBps: number;
  aspectRatio: AspectRatio;
  rawAspectRatio: string;
  audio: {
    present: boolean;
    codec: string | null;
    sampleRate: number;
    channels: number;
    durationSec: number;
    bitrateBps: number;
  };
}

export function getFfprobeBin(): string {
  const custom = process.env.FFPROBE_PATH?.trim();
  if (custom && fs.existsSync(custom)) return custom;
  try {
    const mod = require('@ffprobe-installer/ffprobe') as { path?: string };
    if (mod?.path && fs.existsSync(mod.path)) return mod.path;
  } catch {
    // ignore
  }
  return 'ffprobe';
}

export function getFfmpegBinSafe(): string {
  const custom = process.env.FFMPEG_PATH?.trim();
  if (custom && fs.existsSync(custom)) return custom;
  try {
    const bin = require('ffmpeg-static') as string | null;
    if (bin && fs.existsSync(bin)) return bin;
  } catch {
    // ignore
  }
  return 'ffmpeg';
}

function parseFrameRate(raw?: string): number {
  if (!raw) return 30;
  const parts = raw.split('/');
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      return Number((num / den).toFixed(3));
    }
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Number(n.toFixed(3)) : 30;
}

function classifyAspectRatio(width: number, height: number): AspectRatio {
  const r = width / Math.max(1, height);
  if (r < 0.78) return '9:16';
  if (r > 1.28) return '16:9';
  return '1:1';
}

export async function probeReferenceVideo(videoPath: string): Promise<VideoMetadata> {
  if (!fs.existsSync(videoPath)) {
    throw new Error(`Không tìm thấy tệp video tham chiếu: ${videoPath}`);
  }
  const ext = path.extname(videoPath).toLowerCase();
  if (!SUPPORTED_VIDEO_EXTENSIONS.has(ext)) {
    throw new Error(`Định dạng video "${ext}" không được hỗ trợ. Hỗ trợ: MP4, MOV, WEBM, AVI, MKV.`);
  }

  const stat = fs.statSync(videoPath);
  const { stdout } = await execFileAsync(
    getFfprobeBin(),
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', videoPath],
    { timeout: 30_000, maxBuffer: 8 * 1024 * 1024 },
  );

  const parsed = JSON.parse(stdout) as {
    format?: { format_name?: string; duration?: string; bit_rate?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      r_frame_rate?: string;
      avg_frame_rate?: string;
      nb_frames?: string;
      duration?: string;
      bit_rate?: string;
      sample_rate?: string;
      channels?: number;
      display_aspect_ratio?: string;
    }>;
  };

  const streams = parsed.streams ?? [];
  const vStream = streams.find((s) => s.codec_type === 'video');
  const aStream = streams.find((s) => s.codec_type === 'audio');

  if (!vStream) {
    throw new Error('Tệp không chứa luồng video hợp lệ.');
  }

  const width = vStream.width ?? 1080;
  const height = vStream.height ?? 1920;
  const fps = parseFrameRate(vStream.avg_frame_rate || vStream.r_frame_rate);
  const durationSec = Number(vStream.duration || parsed.format?.duration || 0);
  const totalFrames = vStream.nb_frames
    ? Number(vStream.nb_frames)
    : Math.max(1, Math.round(durationSec * fps));

  return {
    filePath: videoPath,
    fileName: path.basename(videoPath),
    fileSizeBytes: stat.size,
    formatName: parsed.format?.format_name ?? ext.slice(1),
    durationSec: Number(durationSec.toFixed(3)),
    width,
    height,
    fps,
    totalFrames,
    videoCodec: vStream.codec_name ?? 'unknown',
    bitrateBps: Number(parsed.format?.bit_rate || vStream.bit_rate || 0),
    aspectRatio: classifyAspectRatio(width, height),
    rawAspectRatio: vStream.display_aspect_ratio ?? `${width}:${height}`,
    audio: {
      present: Boolean(aStream),
      codec: aStream?.codec_name ?? null,
      sampleRate: Number(aStream?.sample_rate || 44100),
      channels: aStream?.channels ?? 2,
      durationSec: Number(Number(aStream?.duration || durationSec).toFixed(3)),
      bitrateBps: Number(aStream?.bit_rate || 0),
    },
  };
}
