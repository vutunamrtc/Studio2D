import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { getFfmpegBinSafe, type VideoMetadata } from './probe.js';

const execFileAsync = promisify(execFile);

export type FrameExtractionMethod = 'scene-change' | 'interval' | 'motion-peak' | 'keyframe' | 'scene-midpoint';

export interface ExtractedFrameInfo {
  index: number;
  timestampSec: number;
  imagePath: string;
  imageUrl: string;
  sceneId: string;
  method: FrameExtractionMethod;
  reason: string;
  motionScore: number;
  brightness: number;
  warmth: number;
  dominantColors: string[];
}

export interface RawSamplePoint {
  timeSec: number;
  brightness: number;
  warmth: number;
  motionDelta: number;
  edgeEnergy: number;
  dominantHex: string[];
  centerBrightness: number;
  topBrightness: number;
  bottomBrightness: number;
}

export interface AdaptiveExtractionResult {
  framesDir: string;
  contactSheetPath: string | null;
  contactSheetUrl: string | null;
  sceneCutTimes: number[];
  samples: RawSamplePoint[];
  frames: ExtractedFrameInfo[];
  duplicatesSkipped: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Samples the entire video into tiny 48x48 RGB24 frames at `sampleFps` (default 2fps)
 * in a single fast FFmpeg pass to measure motion spikes, luminance, warmth, and color palettes.
 */
async function sampleLowResRgbTimeline(videoPath: string, sampleFps = 2): Promise<RawSamplePoint[]> {
  const w = 48;
  const h = 48;
  const frameBytes = w * h * 3;

  const { stdout } = await execFileAsync(
    getFfmpegBinSafe(),
    [
      '-v',
      'error',
      '-i',
      videoPath,
      '-vf',
      `fps=${sampleFps},scale=${w}:${h}:flags=area`,
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      'pipe:1',
    ],
    {
      encoding: 'buffer',
      timeout: 120_000,
      maxBuffer: 64 * 1024 * 1024,
    },
  );

  const buf = stdout as unknown as Buffer;
  const count = Math.floor(buf.length / frameBytes);
  const points: RawSamplePoint[] = [];
  let prevOffset = -1;

  for (let i = 0; i < count; i += 1) {
    const offset = i * frameBytes;
    let sumLuma = 0;
    let sumR = 0;
    let sumB = 0;
    let sumDelta = 0;
    let edgeAccum = 0;
    let topLuma = 0;
    let centerLuma = 0;
    let bottomLuma = 0;

    // 4x4x4 quantized color histogram for dominant colors
    const buckets = new Map<number, { count: number; r: number; g: number; b: number }>();

    const pixels = w * h;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = offset + (y * w + x) * 3;
        const r = buf[p]!;
        const g = buf[p + 1]!;
        const b = buf[p + 2]!;
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        sumLuma += luma;
        sumR += r;
        sumB += b;

        if (y < h / 3) topLuma += luma;
        else if (y < (h * 2) / 3) centerLuma += luma;
        else bottomLuma += luma;

        if (prevOffset >= 0) {
          const pp = prevOffset + (y * w + x) * 3;
          sumDelta +=
            (Math.abs(r - buf[pp]!) + Math.abs(g - buf[pp + 1]!) + Math.abs(b - buf[pp + 2]!)) / 3;
        }

        if (x > 0) {
          const lp = p - 3;
          edgeAccum += Math.abs(r - buf[lp]!) + Math.abs(g - buf[lp + 1]!) + Math.abs(b - buf[lp + 2]!);
        }

        const key = ((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6);
        const bucket = buckets.get(key);
        if (bucket) {
          bucket.count += 1;
          bucket.r += r;
          bucket.g += g;
          bucket.b += b;
        } else {
          buckets.set(key, { count: 1, r, g, b });
        }
      }
    }

    const sortedBuckets = Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    const dominantHex = sortedBuckets.map((bk) =>
      rgbToHex(bk.r / bk.count, bk.g / bk.count, bk.b / bk.count),
    );

    const thirdPixels = pixels / 3;
    points.push({
      timeSec: Number((i / sampleFps).toFixed(2)),
      brightness: Number((sumLuma / pixels / 255).toFixed(3)),
      warmth: Number(((sumR - sumB) / pixels / 255).toFixed(3)),
      motionDelta: prevOffset >= 0 ? Number((sumDelta / pixels / 255).toFixed(3)) : 0,
      edgeEnergy: Number((edgeAccum / pixels / 765).toFixed(3)),
      dominantHex,
      topBrightness: Number((topLuma / thirdPixels / 255).toFixed(3)),
      centerBrightness: Number((centerLuma / thirdPixels / 255).toFixed(3)),
      bottomBrightness: Number((bottomLuma / thirdPixels / 255).toFixed(3)),
    });
    prevOffset = offset;
  }

  return points;
}

/**
 * Detects real scene cuts via FFmpeg `select='gt(scene,threshold)'` filter + showinfo.
 */
async function detectSceneCutTimestamps(
  videoPath: string,
  sensitivity: number,
  durationSec: number,
): Promise<number[]> {
  // Sensitivity 0.1..0.9 -> FFmpeg scene threshold ~ 0.48 down to 0.14
  const threshold = Math.max(0.12, Math.min(0.55, 0.56 - sensitivity * 0.42));
  const { stderr } = await execFileAsync(
    getFfmpegBinSafe(),
    [
      '-i',
      videoPath,
      '-vf',
      `select='gt(scene,${threshold.toFixed(3)})',showinfo`,
      '-f',
      'null',
      '-',
    ],
    { timeout: 120_000, maxBuffer: 16 * 1024 * 1024 },
  );

  const times: number[] = [];
  const regex = /pts_time:([0-9.]+)/g;
  let match: RegExpExecArray | null = null;
  while ((match = regex.exec(stderr)) !== null) {
    const t = Number(match[1]);
    if (Number.isFinite(t) && t > 0.6 && t < durationSec - 0.5) {
      if (times.length === 0 || t - times[times.length - 1]! >= 1.2) {
        times.push(Number(t.toFixed(2)));
      }
    }
  }
  return times;
}

async function extractSingleFrameJpg(videoPath: string, timeSec: number, outPath: string): Promise<void> {
  await execFileAsync(
    getFfmpegBinSafe(),
    [
      '-y',
      '-v',
      'error',
      '-ss',
      Math.max(0, timeSec).toFixed(3),
      '-i',
      videoPath,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      '-vf',
      'scale=540:-2',
      outPath,
    ],
    { timeout: 20_000 },
  );
}

export interface AdaptiveExtractionOptions {
  intervalSec?: number;
  sceneSensitivity?: number;
  maxFrames?: number;
  urlPrefix: string;
}

export async function runAdaptiveFrameExtraction(
  videoPath: string,
  meta: VideoMetadata,
  analysisDir: string,
  options: AdaptiveExtractionOptions,
): Promise<AdaptiveExtractionResult> {
  const intervalSec = Math.max(1.0, Math.min(10, options.intervalSec ?? 3.0));
  const sceneSensitivity = Math.max(0.1, Math.min(0.95, options.sceneSensitivity ?? 0.62));
  const maxFrames = Math.max(8, Math.min(48, options.maxFrames ?? 28));

  const framesDir = path.join(analysisDir, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });

  // Run low-res RGB motion/color pass & FFmpeg scene-cut detection in parallel
  const [samples, ffmpegCuts] = await Promise.all([
    sampleLowResRgbTimeline(videoPath, 2),
    detectSceneCutTimestamps(videoPath, sceneSensitivity, meta.durationSec),
  ]);

  // Merge FFmpeg cuts with strong motion spikes if FFmpeg found too few cuts
  const sceneCutTimes = [...ffmpegCuts];
  if (sceneCutTimes.length < 3 && samples.length > 4) {
    const sortedMotion = [...samples]
      .filter((s) => s.timeSec > 1.2 && s.timeSec < meta.durationSec - 1.0)
      .sort((a, b) => b.motionDelta - a.motionDelta);
    for (const peak of sortedMotion) {
      if (peak.motionDelta < 0.14) break;
      if (!sceneCutTimes.some((c) => Math.abs(c - peak.timeSec) < 2.2)) {
        sceneCutTimes.push(peak.timeSec);
      }
      if (sceneCutTimes.length >= 10) break;
    }
    sceneCutTimes.sort((a, b) => a - b);
  }

  // Build scene intervals
  const boundaries = [0, ...sceneCutTimes, meta.durationSec];
  const sceneIntervals = boundaries.slice(0, -1).map((start, idx) => ({
    id: `SC${String(idx + 1).padStart(2, '0')}`,
    startSec: start,
    endSec: boundaries[idx + 1]!,
  }));

  const findSceneId = (t: number) =>
    sceneIntervals.find((s) => t >= s.startSec && t < s.endSec)?.id ??
    sceneIntervals[sceneIntervals.length - 1]?.id ??
    'SC01';

  const findNearestSample = (t: number): RawSamplePoint => {
    if (samples.length === 0) {
      return {
        timeSec: t,
        brightness: 0.35,
        warmth: 0.05,
        motionDelta: 0.05,
        edgeEnergy: 0.1,
        dominantHex: ['#1E2534', '#7C4B24', '#FFB703'],
        topBrightness: 0.25,
        centerBrightness: 0.4,
        bottomBrightness: 0.3,
      };
    }
    let best = samples[0]!;
    let bestDist = Math.abs(best.timeSec - t);
    for (const s of samples) {
      const d = Math.abs(s.timeSec - t);
      if (d < bestDist) {
        best = s;
        bestDist = d;
      }
    }
    return best;
  };

  // Candidate timestamps from 4 strategies
  const candidates: Array<{ timeSec: number; method: FrameExtractionMethod; reason: string; priority: number }> = [];

  // Strategy 1: Scene boundaries + scene midpoints
  sceneIntervals.forEach((sc, idx) => {
    candidates.push({
      timeSec: Number(Math.min(meta.durationSec - 0.1, sc.startSec + 0.18).toFixed(2)),
      method: idx === 0 ? 'keyframe' : 'scene-change',
      reason: idx === 0 ? 'Opening keyframe' : `Scene cut entering ${sc.id}`,
      priority: 10,
    });
    const mid = (sc.startSec + sc.endSec) / 2;
    candidates.push({
      timeSec: Number(mid.toFixed(2)),
      method: 'scene-midpoint',
      reason: `Representative midpoint of ${sc.id}`,
      priority: 9,
    });
  });

  // Strategy 2: Motion peaks (fast movement / character pose / spark flashes)
  const motionPeaks = [...samples]
    .filter((s) => s.motionDelta >= 0.08)
    .sort((a, b) => b.motionDelta - a.motionDelta)
    .slice(0, 12);
  for (const mp of motionPeaks) {
    candidates.push({
      timeSec: mp.timeSec,
      method: 'motion-peak',
      reason: `High motion delta (${(mp.motionDelta * 100).toFixed(1)}%)`,
      priority: 7,
    });
  }

  // Strategy 3: Fixed interval coverage
  for (let t = 0.5; t < meta.durationSec - 0.3; t += intervalSec) {
    candidates.push({
      timeSec: Number(t.toFixed(2)),
      method: 'interval',
      reason: `Fixed interval sample (${intervalSec}s)`,
      priority: 5,
    });
  }

  // Deduplicate near-identical timestamps & skip static near-duplicate frames
  candidates.sort((a, b) => b.priority - a.priority || a.timeSec - b.timeSec);
  const selected: typeof candidates = [];
  let duplicatesSkipped = 0;

  for (const cand of candidates) {
    if (selected.length >= maxFrames) break;
    const tooClose = selected.some((s) => Math.abs(s.timeSec - cand.timeSec) < 0.75);
    if (tooClose) {
      duplicatesSkipped += 1;
      continue;
    }
    const sample = findNearestSample(cand.timeSec);
    // Skip near-identical static interval frames
    if (cand.method === 'interval' && sample.motionDelta < 0.008 && selected.length > 6) {
      duplicatesSkipped += 1;
      continue;
    }
    selected.push(cand);
  }

  selected.sort((a, b) => a.timeSec - b.timeSec);

  const extractedFrames: ExtractedFrameInfo[] = [];
  for (let i = 0; i < selected.length; i += 1) {
    const item = selected[i]!;
    const fileName = `frame_${String(i + 1).padStart(3, '0')}_${Math.round(item.timeSec * 1000)}ms.jpg`;
    const outPath = path.join(framesDir, fileName);
    await extractSingleFrameJpg(videoPath, item.timeSec, outPath);
    const sample = findNearestSample(item.timeSec);
    extractedFrames.push({
      index: i + 1,
      timestampSec: item.timeSec,
      imagePath: outPath,
      imageUrl: `${options.urlPrefix}/frames/${fileName}`,
      sceneId: findSceneId(item.timeSec),
      method: item.method,
      reason: item.reason,
      motionScore: sample.motionDelta,
      brightness: sample.brightness,
      warmth: sample.warmth,
      dominantColors: sample.dominantHex,
    });
  }

  // Build Contact Sheet from extracted frames using FFmpeg tile filter
  let contactSheetPath: string | null = null;
  let contactSheetUrl: string | null = null;
  if (extractedFrames.length > 0) {
    const listFile = path.join(analysisDir, 'frames-concat.txt');
    const concatContent = extractedFrames
      .map((f) => `file '${f.imagePath.replace(/'/g, "'\\''")}'`)
      .join('\n');
    fs.writeFileSync(listFile, concatContent, 'utf8');
    const cols = Math.min(5, Math.max(2, Math.ceil(Math.sqrt(extractedFrames.length))));
    const rows = Math.ceil(extractedFrames.length / cols);
    const sheetPath = path.join(analysisDir, 'contact-sheet.jpg');
    try {
      await execFileAsync(
        getFfmpegBinSafe(),
        [
          '-y',
          '-v',
          'error',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          listFile,
          '-vf',
          `scale=240:-2,tile=${cols}x${rows}:padding=6:margin=8:color=0x090b10`,
          '-frames:v',
          '1',
          '-q:v',
          '3',
          sheetPath,
        ],
        { timeout: 30_000 },
      );
      if (fs.existsSync(sheetPath)) {
        contactSheetPath = sheetPath;
        contactSheetUrl = `${options.urlPrefix}/contact-sheet.jpg`;
      }
    } catch {
      contactSheetPath = null;
      contactSheetUrl = null;
    }
  }

  return {
    framesDir,
    contactSheetPath,
    contactSheetUrl,
    sceneCutTimes,
    samples,
    frames: extractedFrames,
    duplicatesSkipped,
  };
}
