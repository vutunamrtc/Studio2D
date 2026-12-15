import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { getFfmpegBinSafe, type VideoMetadata } from './probe.js';

const execFileAsync = promisify(execFile);

export interface AudioSegmentEvent {
  id: string;
  kind: 'voice-over' | 'music' | 'sfx' | 'silence';
  startSec: number;
  endSec: number;
  meanRms: number;
  peakRms: number;
  confidence: number;
}

export interface AudioAnalysisResult {
  hasAudio: boolean;
  extractedWavPath: string | null;
  extractedWavUrl: string | null;
  meanVolumeDb: number | null;
  maxVolumeDb: number | null;
  silenceIntervals: Array<{ startSec: number; endSec: number; durationSec: number }>;
  energyTimeline: Array<{ timeSec: number; rms: number }>;
  segments: AudioSegmentEvent[];
  hasVoiceOver: boolean;
  hasBackgroundMusic: boolean;
  hasSfx: boolean;
}

export async function analyzeReferenceAudio(
  videoPath: string,
  meta: VideoMetadata,
  analysisDir: string,
  urlPrefix: string,
): Promise<AudioAnalysisResult> {
  if (!meta.audio.present) {
    return {
      hasAudio: false,
      extractedWavPath: null,
      extractedWavUrl: null,
      meanVolumeDb: null,
      maxVolumeDb: null,
      silenceIntervals: [],
      energyTimeline: [],
      segments: [],
      hasVoiceOver: false,
      hasBackgroundMusic: false,
      hasSfx: false,
    };
  }

  const outWav = path.join(analysisDir, 'reference-audio.wav');
  await execFileAsync(
    getFfmpegBinSafe(),
    ['-y', '-v', 'error', '-i', videoPath, '-vn', '-ar', '44100', '-ac', '2', outWav],
    { timeout: 60_000 },
  );

  // Detect volume & silence intervals via FFmpeg filters
  const { stderr: volErr } = await execFileAsync(
    getFfmpegBinSafe(),
    [
      '-i',
      outWav,
      '-af',
      'silencedetect=noise=-34dB:d=0.35,volumedetect',
      '-f',
      'null',
      '-',
    ],
    { timeout: 60_000, maxBuffer: 8 * 1024 * 1024 },
  );

  const meanMatch = /mean_volume:\s*(-?[0-9.]+)\s*dB/.exec(volErr);
  const maxMatch = /max_volume:\s*(-?[0-9.]+)\s*dB/.exec(volErr);
  const meanVolumeDb = meanMatch ? Number(meanMatch[1]) : null;
  const maxVolumeDb = maxMatch ? Number(maxMatch[1]) : null;

  const silenceIntervals: Array<{ startSec: number; endSec: number; durationSec: number }> = [];
  const startMatches = Array.from(volErr.matchAll(/silence_start:\s*([0-9.]+)/g)).map((m) => Number(m[1]));
  const endMatches = Array.from(volErr.matchAll(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/g));
  for (let i = 0; i < endMatches.length; i += 1) {
    const startSec = startMatches[i] ?? Math.max(0, Number(endMatches[i]![1]) - Number(endMatches[i]![2]));
    const endSec = Number(endMatches[i]![1]);
    const durationSec = Number(endMatches[i]![2]);
    silenceIntervals.push({
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(endSec.toFixed(2)),
      durationSec: Number(durationSec.toFixed(2)),
    });
  }

  // Extract 8kHz mono s16le PCM to compute 250ms RMS energy timeline
  const sampleRate = 8000;
  const { stdout: pcmStdout } = await execFileAsync(
    getFfmpegBinSafe(),
    ['-v', 'error', '-i', outWav, '-ar', String(sampleRate), '-ac', '1', '-f', 's16le', 'pipe:1'],
    { encoding: 'buffer', timeout: 60_000, maxBuffer: 32 * 1024 * 1024 },
  );

  const pcmBuf = pcmStdout as unknown as Buffer;
  const totalSamples = Math.floor(pcmBuf.length / 2);
  const windowSamples = Math.floor(sampleRate * 0.25); // 250ms buckets
  const energyTimeline: Array<{ timeSec: number; rms: number }> = [];

  for (let offset = 0; offset < totalSamples; offset += windowSamples) {
    const end = Math.min(totalSamples, offset + windowSamples);
    let sumSq = 0;
    for (let s = offset; s < end; s += 1) {
      const val = pcmBuf.readInt16LE(s * 2) / 32768;
      sumSq += val * val;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - offset));
    energyTimeline.push({
      timeSec: Number((offset / sampleRate).toFixed(2)),
      rms: Number(rms.toFixed(4)),
    });
  }

  const rmsValues = energyTimeline.map((e) => e.rms).filter((v) => v > 0.002);
  const avgRms = rmsValues.length > 0 ? rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length : 0.05;
  const highThresh = Math.max(0.035, avgRms * 0.85);
  const peakThresh = Math.max(0.12, avgRms * 1.75);

  // Segment continuous voice-over vs background music vs SFX peaks
  const segments: AudioSegmentEvent[] = [];
  let curStart: number | null = null;
  let curSum = 0;
  let curPeak = 0;
  let curCount = 0;
  let segIdx = 1;

  for (const pt of energyTimeline) {
    if (pt.rms >= highThresh) {
      if (curStart === null) {
        curStart = pt.timeSec;
        curSum = 0;
        curPeak = 0;
        curCount = 0;
      }
      curSum += pt.rms;
      curPeak = Math.max(curPeak, pt.rms);
      curCount += 1;
    } else if (curStart !== null) {
      const endSec = pt.timeSec;
      if (endSec - curStart >= 0.4) {
        segments.push({
          id: `aud-vo-${segIdx++}`,
          kind: curPeak >= peakThresh && endSec - curStart < 1.0 ? 'sfx' : 'voice-over',
          startSec: curStart,
          endSec,
          meanRms: Number((curSum / Math.max(1, curCount)).toFixed(3)),
          peakRms: Number(curPeak.toFixed(3)),
          confidence: 0.78,
        });
      }
      curStart = null;
    }
  }
  if (curStart !== null) {
    const endSec = Number(meta.durationSec.toFixed(2));
    segments.push({
      id: `aud-vo-${segIdx++}`,
      kind: 'voice-over',
      startSec: curStart,
      endSec,
      meanRms: Number((curSum / Math.max(1, curCount)).toFixed(3)),
      peakRms: Number(curPeak.toFixed(3)),
      confidence: 0.78,
    });
  }

  // Add continuous background music layer if low floor energy persists across > 70% of frames
  const nonSilentRatio = energyTimeline.filter((e) => e.rms > 0.008).length / Math.max(1, energyTimeline.length);
  const hasBackgroundMusic = nonSilentRatio > 0.65;
  if (hasBackgroundMusic) {
    segments.unshift({
      id: 'aud-bgm-main',
      kind: 'music',
      startSec: 0,
      endSec: Number(meta.durationSec.toFixed(2)),
      meanRms: Number((avgRms * 0.45).toFixed(3)),
      peakRms: Number(avgRms.toFixed(3)),
      confidence: 0.82,
    });
  }

  return {
    hasAudio: true,
    extractedWavPath: fs.existsSync(outWav) ? outWav : null,
    extractedWavUrl: fs.existsSync(outWav) ? `${urlPrefix}/reference-audio.wav` : null,
    meanVolumeDb,
    maxVolumeDb,
    silenceIntervals,
    energyTimeline,
    segments,
    hasVoiceOver: segments.some((s) => s.kind === 'voice-over'),
    hasBackgroundMusic,
    hasSfx: segments.some((s) => s.kind === 'sfx') || (maxVolumeDb !== null && maxVolumeDb > -6),
  };
}
