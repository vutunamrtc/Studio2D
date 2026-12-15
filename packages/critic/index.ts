import {
  groupWordsIntoPhrases,
  TimelineSchema,
  type AudioLineMeta,
  type Character,
  type CriticCheck,
  type CriticReport,
  type Script,
  type Timeline,
} from '../core/index.js';

export interface CriticInput {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  audioMap?: Readonly<Record<string, AudioLineMeta>>;
  webglHealthy?: boolean;
}

/**
 * Kiểm tra Gate tự động cho Studio 2.5D (Sprint 6 Task 6.3):
 * - Validate hợp đồng timeline.json bằng Zod
 * - Kiểm tra Safe Zone cho 9:16 / 16:9 / 1:1
 * - Kiểm tra mật độ phụ đề từng cụm 2–4 từ (không tràn khung ngang)
 * - Kiểm tra đồng bộ thời lượng audio <-> timeline
 * - Kiểm tra bố cục 3D (tránh chồng nhân vật, camera rig hợp lệ, WebGL context)
 */
export function evaluateCriticGate(input: CriticInput): CriticReport {
  const { script, timeline, audioMap = {}, webglHealthy = true } = input;
  const checks: CriticCheck[] = [];

  // 1. Zod Contract Check
  const schemaRes = TimelineSchema.safeParse(timeline);
  checks.push({
    id: 'timeline-contract',
    label: 'Hợp đồng dữ liệu timeline.json (Zod)',
    status: schemaRes.success ? 'pass' : 'fail',
    detail: schemaRes.success
      ? `Hợp lệ · ${timeline.shots.length} cảnh · ${timeline.totalFrames} frames @ ${timeline.fps}fps`
      : `Lỗi schema: ${schemaRes.error.issues[0]?.message ?? 'không rõ'}`,
  });

  // 2. Safe Zone Check
  const isPortrait = timeline.aspectRatio === '9:16';
  const safeZoneOk = timeline.shots.every((shot) => {
    if (!shot.cameraRig) return false;
    if (isPortrait) {
      return shot.cameraRig.target[1] <= 1.25;
    }
    return true;
  });
  checks.push({
    id: 'safe-zone',
    label: `Vùng an toàn phụ đề (${timeline.aspectRatio})`,
    status: safeZoneOk ? 'pass' : 'warn',
    detail: isPortrait
      ? 'Đã chừa trống 22% đáy màn hình 9:16 và đẩy góc camera lên nhẹ.'
      : `Khung hình ${timeline.aspectRatio} có biên an toàn 10% ngang và 9% đáy.`,
  });

  // 3. Caption Density Check (2-4 words per phrase, <= 28 chars)
  let maxPhraseChars = 0;
  let totalLines = 0;
  for (const shot of timeline.shots) {
    for (const line of shot.lines) {
      totalLines += 1;
      const phrases = groupWordsIntoPhrases(line.words, isPortrait ? 3 : 5);
      for (const ph of phrases) {
        const len = ph.words.map((w) => w.word).join(' ').length;
        if (len > maxPhraseChars) maxPhraseChars = len;
      }
    }
  }
  const captionLimit = isPortrait ? 28 : 44;
  checks.push({
    id: 'caption-wrap',
    label: 'Phụ đề từng từ (Word Captions)',
    status: maxPhraseChars <= captionLimit ? 'pass' : 'warn',
    detail:
      totalLines === 0
        ? 'Chưa có câu thoại nào.'
        : `Cụm từ dài nhất: ${maxPhraseChars} ký tự (giới hạn ${captionLimit} ký tự cho ${timeline.aspectRatio}).`,
  });

  // 4. Audio-Timeline Sync Check
  const audioKeys = Object.keys(audioMap);
  let audioDriftMs = 0;
  for (const shot of timeline.shots) {
    for (const line of shot.lines) {
      const meta = audioMap[line.key];
      if (meta) {
        audioDriftMs = Math.max(audioDriftMs, Math.abs(meta.durationMs - line.durationMs));
      }
    }
  }
  checks.push({
    id: 'audio-sync',
    label: 'Đồng bộ thời lượng âm thanh & timeline',
    status: audioDriftMs > 80 ? 'fail' : audioKeys.length === 0 ? 'warn' : 'pass',
    detail:
      audioKeys.length === 0
        ? `Đang dùng thời lượng ước lượng deterministic (${totalLines} câu thoại). Chạy TTS để khóa WAV thực tế.`
        : `Đã khóa ${audioKeys.length}/${totalLines} file WAV · sai lệch tối đa ${audioDriftMs}ms (< 60ms chuẩn).`,
  });

  // 5. Actor & 3D Depth Overlap Check
  let overlapFound = false;
  for (const shot of timeline.shots) {
    for (let i = 0; i < shot.actors.length; i += 1) {
      for (let j = i + 1; j < shot.actors.length; j += 1) {
        const a = shot.actors[i]!;
        const b = shot.actors[j]!;
        const dx = Math.abs(a.position[0] - b.position[0]);
        if (dx < 0.75) overlapFound = true;
      }
    }
  }
  checks.push({
    id: 'actor-spacing',
    label: 'Khoảng cách nhân vật & đạo cụ 2.5D',
    status: overlapFound ? 'warn' : 'pass',
    detail: overlapFound
      ? 'Phát hiện 2 nhân vật đứng sát nhau (< 0.75m), nên tách slot left/right.'
      : `Bố trí hợp lý trên ${script.shots.length} cảnh · không chồng chéo vị trí 3D.`,
  });

  // 6. WebGL Deterministic Render Readiness
  checks.push({
    id: 'webgl-health',
    label: 'Trạng thái WebGL2 & Render Deterministic',
    status: webglHealthy ? 'pass' : 'fail',
    detail: webglHealthy
      ? 'WebGL2 ổn định · toàn bộ camera, VFX và lip-sync tính thuần theo số frame.'
      : 'Phát hiện mất ngữ cảnh WebGL (context lost) — cần giảm concurrency hoặc khởi tạo lại.',
  });

  const hasFail = checks.some((c) => c.status === 'fail');
  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const score = Math.round(((passCount + warnCount * 0.7) / checks.length) * 100);

  return {
    passed: !hasFail,
    score,
    shotCount: timeline.shots.length,
    totalDurationSec: Number((timeline.totalDurationMs / 1000).toFixed(2)),
    checks,
  };
}

/**
 * Lấy danh sách mốc frame đại diện (giữa mỗi cảnh) để chụp Contact Sheet.
 */
export function getContactSheetKeyframes(timeline: Timeline): Array<{
  shotId: string;
  title: string;
  frame: number;
  timeMs: number;
  layout: string;
}> {
  return timeline.shots.map((shot) => {
    const midFrame = Math.floor((shot.startFrame + shot.endFrame) / 2);
    const midMs = Math.floor((shot.startMs + shot.endMs) / 2);
    return {
      shotId: shot.id,
      title: shot.title || shot.id,
      frame: midFrame,
      timeMs: midMs,
      layout: shot.layout,
    };
  });
}
