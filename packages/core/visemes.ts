import type { Timeline, Viseme, WordTiming } from './schemas.js';

function stripVietnameseTones(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/**
 * Ánh xạ âm tiết tiếng Việt sang 6 khẩu hình (Viseme) cơ bản:
 * A (a, ă, â) | O (o, ô, ơ) | E (e, ê, i, y) | U (u, ư) | M (m, b, p) | REST
 */
export function mapVietnameseSyllableToViseme(rawWord: string): Viseme {
  const cleaned = rawWord.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase();
  if (!cleaned) return 'REST';

  const plain = stripVietnameseTones(cleaned);

  // Ưu tiên âm môi khép nếu âm tiết cực ngắn không rõ nguyên âm
  if (/^[mbp]+$/.test(plain)) return 'M';

  // Kiểm tra nguyên âm chính theo độ mở đặc trưng của tiếng Việt
  if (/[a]/.test(plain)) return 'A';
  if (/[o]/.test(plain)) return 'O';
  if (/[u]/.test(plain)) return 'U';
  if (/[eiy]/.test(plain)) return 'E';

  if (/^[mbp]/.test(plain)) return 'M';
  return 'A';
}

export function startsWithBilabial(rawWord: string): boolean {
  const plain = stripVietnameseTones(rawWord.replace(/^[^\p{L}]+/u, ''));
  return /^(m|b|p)/.test(plain);
}

/**
 * Tạo mảng WordTiming (từng từ + timestamp + viseme tiếng Việt).
 * Nếu có dữ liệu Forced Alignment (WhisperX) thì giữ nguyên mốc thời gian chính xác và gắn viseme.
 */
export function buildWordTimings(
  text: string,
  startMs: number,
  endMs: number,
  forcedWords?: ReadonlyArray<{ word: string; startMs: number; endMs: number }>,
): WordTiming[] {
  if (forcedWords && forcedWords.length > 0) {
    return forcedWords.map((item) => ({
      word: item.word,
      startMs: Math.max(startMs, Math.round(item.startMs)),
      endMs: Math.max(startMs + 40, Math.round(item.endMs)),
      viseme: mapVietnameseSyllableToViseme(item.word),
    }));
  }

  const tokens = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return [];

  const totalDur = Math.max(120, endMs - startMs);
  const weights = tokens.map((tok) => {
    const cleanLen = Math.max(2, tok.replace(/[^\p{L}\p{N}]/gu, '').length);
    const punctBonus = /[,;:]/.test(tok) ? 1.8 : /[.!?…]/.test(tok) ? 2.6 : 0;
    return cleanLen + punctBonus;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

  let cursor = startMs;
  return tokens.map((word, idx) => {
    const isLast = idx === tokens.length - 1;
    const slice = isLast ? endMs - cursor : Math.max(60, Math.round((weights[idx]! / totalWeight) * totalDur));
    const wStart = cursor;
    const wEnd = isLast ? Math.max(wStart + 60, endMs) : Math.min(endMs, wStart + slice);
    cursor = wEnd;
    return {
      word,
      startMs: wStart,
      endMs: wEnd,
      viseme: mapVietnameseSyllableToViseme(word),
    };
  });
}

/**
 * Lấy khẩu hình (viseme) chính xác tại thời điểm ms theo câu thoại hiện tại.
 * Hỗ trợ chớp môi M (b, m, p) ở 22% đầu âm tiết trước khi mở nguyên âm.
 */
export function getVisemeAtMs(words: ReadonlyArray<WordTiming>, ms: number): Viseme {
  const active = words.find((w) => ms >= w.startMs && ms < w.endMs);
  if (!active) return 'REST';
  const dur = Math.max(1, active.endMs - active.startMs);
  const ratio = (ms - active.startMs) / dur;
  if (ratio < 0.22 && startsWithBilabial(active.word)) {
    return 'M';
  }
  return active.viseme;
}

/**
 * Nhóm từ thành cụm 2–4 từ (phù hợp khung 9:16 và 16:9, tránh tràn chữ).
 */
export interface CaptionPhrase {
  words: WordTiming[];
  startMs: number;
  endMs: number;
}

export function groupWordsIntoPhrases(words: ReadonlyArray<WordTiming>, maxWordsPerPhrase = 4): CaptionPhrase[] {
  if (words.length === 0) return [];
  const phrases: CaptionPhrase[] = [];
  let bucket: WordTiming[] = [];

  for (const w of words) {
    bucket.push(w);
    const endsPunct = /[.!?,;:…]$/.test(w.word);
    const charLen = bucket.reduce((sum, item) => sum + item.word.length + 1, 0);
    if (bucket.length >= maxWordsPerPhrase || (endsPunct && bucket.length >= 2) || charLen >= 22) {
      phrases.push({
        words: bucket,
        startMs: bucket[0]!.startMs,
        endMs: bucket[bucket.length - 1]!.endMs,
      });
      bucket = [];
    }
  }
  if (bucket.length > 0) {
    phrases.push({
      words: bucket,
      startMs: bucket[0]!.startMs,
      endMs: bucket[bucket.length - 1]!.endMs,
    });
  }
  return phrases;
}

/**
 * Auto-ducking nhạc nền deterministic theo timeline:
 * Hạ xuống ~0.15 khi có thoại, nâng lên ~0.45 ở khoảng lặng (chuyển mượt 180ms).
 */
export function computeMusicDuckingVolume(
  timeline: Timeline,
  ms: number,
  idleVolume = 0.45,
  speechVolume = 0.15,
  rampMs = 180,
): number {
  let minDistanceToSpeech = Infinity;
  for (const shot of timeline.shots) {
    for (const line of shot.lines) {
      if (ms >= line.startMs && ms <= line.endMs) {
        return speechVolume;
      }
      const dist = ms < line.startMs ? line.startMs - ms : ms - line.endMs;
      if (dist < minDistanceToSpeech) minDistanceToSpeech = dist;
    }
  }
  if (minDistanceToSpeech >= rampMs) return idleVolume;
  const t = Math.max(0, Math.min(1, minDistanceToSpeech / rampMs));
  return speechVolume + (idleVolume - speechVolume) * t;
}
