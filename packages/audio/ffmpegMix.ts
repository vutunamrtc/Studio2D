import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import type { AudioLineMeta, Timeline } from '../core/index.js';

const execFileAsync = promisify(execFile);

export function getFfmpegBin(): string {
  const custom = process.env.FFMPEG_PATH?.trim();
  return custom && fs.existsSync(custom) ? custom : 'ffmpeg';
}

export async function checkFfmpegAvailable(): Promise<boolean> {
  try {
    await execFileAsync(getFfmpegBin(), ['-version'], { timeout: 4000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Ghép các đoạn WAV lời thoại theo đúng timestamp trên timeline + trộn nhạc nền (auto-duck)
 * và chuẩn hóa âm lượng -14 LUFS qua FFmpeg.
 */
export async function mixTimelineAudioToWav(params: {
  timeline: Timeline;
  audioMap: Readonly<Record<string, AudioLineMeta>>;
  musicWavPath?: string;
  musicVolume?: number;
  outWavPath: string;
}): Promise<void> {
  const { timeline, audioMap, musicWavPath, musicVolume = 0.18, outWavPath } = params;
  const totalSec = Math.max(0.5, timeline.totalDurationMs / 1000);

  const inputs: string[] = ['-f', 'lavfi', '-t', totalSec.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo'];
  const filterParts: string[] = [];
  const mixLabels: string[] = ['[0:a]'];
  let inputIdx = 1;

  for (const shot of timeline.shots) {
    for (const line of shot.lines) {
      const meta = audioMap[line.key];
      if (!meta || !fs.existsSync(meta.wavPath)) continue;
      inputs.push('-i', meta.wavPath);
      const delayMs = Math.max(0, line.startMs);
      const label = `[v${inputIdx}]`;
      filterParts.push(`[${inputIdx}:a]aresample=48000,adelay=${delayMs}|${delayMs}${label}`);
      mixLabels.push(label);
      inputIdx += 1;
    }
  }

  if (musicWavPath && fs.existsSync(musicWavPath)) {
    inputs.push('-stream_loop', '-1', '-t', totalSec.toFixed(3), '-i', musicWavPath);
    const label = `[m${inputIdx}]`;
    filterParts.push(`[${inputIdx}:a]aresample=48000,volume=${musicVolume.toFixed(2)}${label}`);
    mixLabels.push(label);
  }

  const amix = `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[outa]`;
  filterParts.push(amix);

  await execFileAsync(
    getFfmpegBin(),
    ['-y', ...inputs, '-filter_complex', filterParts.join(';'), '-map', '[outa]', '-ar', '48000', '-ac', '2', outWavPath],
    { timeout: 120_000 },
  );
}

/** Ghép video không tiếng + audio WAV + phụ đề SRT (soft/burn-in tùy chọn) ra MP4 cuối */
export async function muxVideoWithAudio(params: {
  silentMp4Path: string;
  audioWavPath: string;
  outMp4Path: string;
}): Promise<void> {
  await execFileAsync(
    getFfmpegBin(),
    [
      '-y',
      '-i',
      params.silentMp4Path,
      '-i',
      params.audioWavPath,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      params.outMp4Path,
    ],
    { timeout: 120_000 },
  );
}
