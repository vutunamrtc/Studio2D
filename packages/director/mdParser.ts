import { parse as parseYaml } from 'yaml';
import {
  AspectRatioSchema,
  CameraMoveSchema,
  CharacterStyleSchema,
  EmotionSchema,
  TransitionSchema,
  type AspectRatio,
  type CameraMove,
  type Character,
  type CharacterStyle,
  type Emotion,
  type Line,
  type Script,
  type Shot,
  type Transition,
} from '../core/index.js';

const SHIRT_PALETTE = ['#8FA3B8', '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6'];
const HAT_CYCLE: Array<'none' | 'cap' | 'beanie' | 'non-la'> = ['cap', 'none', 'beanie', 'non-la'];

const EMOTION_ALIASES: Record<string, Emotion> = {
  vui: 'happy',
  happy: 'happy',
  binhtinh: 'calm',
  nhammat: 'calm',
  calm: 'calm',
  cuoi: 'laugh',
  laugh: 'laugh',
  buon: 'sad',
  sad: 'sad',
  ngacnhien: 'surprised',
  surprised: 'surprised',
  gian: 'angry',
  angry: 'angry',
  suynghi: 'thinking',
  thinking: 'thinking',
  chan: 'tired',
  luom: 'tired',
  tired: 'tired',
  moho: 'sweat',
  lo: 'sweat',
  sweat: 'sweat',
};

const BG_ALIASES: Record<string, string> = {
  pho: 'city',
  thanhpho: 'city',
  city: 'city',
  duong: 'road',
  xebuyt: 'road',
  road: 'road',
  vanphong: 'office',
  congty: 'office',
  office: 'office',
  congvien: 'park',
  park: 'park',
  phong: 'room',
  nha: 'room',
  room: 'room',
  dem: 'night',
  night: 'night',
};

function toKebabId(raw: string): string {
  const noAccent = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
  const slug = noAccent.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'nhan-vat';
}

function normalizeKey(raw: string): string {
  return toKebabId(raw).replace(/-/g, '');
}

function guessGender(name: string): 'male' | 'female' {
  const norm = normalizeKey(name);
  const femaleHints = ['lan', 'linh', 'mai', 'hoa', 'ngoc', 'thao', 'trang', 'chi', 'co', 'ba', 'me', 'nu'];
  return femaleHints.some((h) => norm.includes(h)) ? 'female' : 'male';
}

function parseEmotion(raw?: string): Emotion {
  if (!raw) return 'neutral';
  const norm = normalizeKey(raw);
  if (EMOTION_ALIASES[norm]) return EMOTION_ALIASES[norm];
  const parsed = EmotionSchema.safeParse(raw.trim().toLowerCase());
  return parsed.success ? parsed.data : 'neutral';
}

function parseCamera(raw?: string, fallbackIdx = 0): CameraMove {
  if (raw) {
    const parsed = CameraMoveSchema.safeParse(raw.trim().toLowerCase());
    if (parsed.success) return parsed.data;
  }
  const cycle: CameraMove[] = ['zoom-in', 'pan-right', 'static', 'pan-left'];
  return cycle[fallbackIdx % cycle.length]!;
}

function parseTransition(raw?: string): Transition {
  if (!raw) return 'cut';
  const parsed = TransitionSchema.safeParse(raw.trim().toLowerCase());
  return parsed.success ? parsed.data : 'cut';
}

export interface CompiledMarkdownResult {
  script: Script;
  characters: Character[];
}

export function compileMarkdownScript(markdown: string): CompiledMarkdownResult {
  let body = markdown.replace(/\r\n/g, '\n').trim();
  let frontmatter: Record<string, unknown> = {};

  if (body.startsWith('---')) {
    const endIdx = body.indexOf('\n---', 3);
    if (endIdx !== -1) {
      const yamlBlock = body.slice(3, endIdx).trim();
      const parsed = parseYaml(yamlBlock);
      if (parsed && typeof parsed === 'object') {
        frontmatter = parsed as Record<string, unknown>;
      }
      body = body.slice(endIdx + 4).trim();
    }
  }

  let docTitle = typeof frontmatter.title === 'string' ? frontmatter.title.trim() : '';
  const aspectRes = AspectRatioSchema.safeParse(frontmatter.aspect ?? frontmatter.aspectRatio);
  const aspectRatio: AspectRatio = aspectRes.success ? aspectRes.data : '9:16';

  const styleRes = CharacterStyleSchema.safeParse(frontmatter.style);
  const defaultCharStyle: CharacterStyle = styleRes.success ? styleRes.data : 'bean-cartoon';
  const music = typeof frontmatter.music === 'string' ? frontmatter.music : 'lofi';
  const theme = typeof frontmatter.theme === 'string' ? frontmatter.theme : 'studio';
  const voiceOverrides =
    frontmatter.voices && typeof frontmatter.voices === 'object'
      ? (frontmatter.voices as Record<string, string>)
      : {};

  const rawLines = body.split('\n');
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let current: { heading: string; lines: string[] } | null = null;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('# ') && !docTitle) {
      docTitle = line.slice(2).trim();
      continue;
    }

    if (line.startsWith('## ')) {
      if (current) sections.push(current);
      current = { heading: line.slice(3).trim(), lines: [] };
      continue;
    }

    if (!current) {
      current = { heading: 'Cảnh 1', lines: [] };
    }
    current.lines.push(line);
  }
  if (current) sections.push(current);

  if (sections.length === 0) {
    throw new Error('Kịch bản .md chưa có nội dung cảnh hoặc lời thoại.');
  }

  const charMap = new Map<string, Character>();
  const ensureCharacter = (displayName: string): Character => {
    const id = toKebabId(displayName);
    const existing = charMap.get(id);
    if (existing) return existing;

    const idx = charMap.size;
    const charObj: Character = {
      id,
      name: displayName.trim(),
      gender: guessGender(displayName),
      style: defaultCharStyle,
      voice: voiceOverrides[id] ?? voiceOverrides[displayName.trim()] ?? 'auto',
      appearance: {
        headColor: '#F6C99E',
        shirtColor: SHIRT_PALETTE[idx % SHIRT_PALETTE.length]!,
        pantsColor: '#1E293B',
        outlineColor: '#111827',
        hat: HAT_CYCLE[idx % HAT_CYCLE.length]!,
        hatColor: '#DC2626',
        glasses: false,
        stickerOutline: true,
      },
    };
    charMap.set(id, charObj);
    return charObj;
  };

  const shots: Shot[] = sections.map((sec, idx) => {
    const shotId = `SH${String(idx + 1).padStart(3, '0')}`;
    let bgPreset = 'room';
    let bgImage: string | undefined;
    let cameraRaw: string | undefined;
    let transitionRaw: string | undefined;
    let shotSizeRaw: string | undefined;
    let deskExplicit: boolean | undefined;
    let glowProp: 'none' | 'amber' | 'lamp' = 'none';
    const dialogLines: Line[] = [];
    const shotSpeakers: string[] = [];

    for (const item of sec.lines) {
      const metaMatch = /^(bối cảnh|boi canh|bg|ảnh nền|anh nen|image|camera|cam|cỡ cảnh|co canh|size|bàn|ban|desk|đèn|den|glow|chuyển cảnh|transition)\s*:\s*(.+)$/i.exec(
        item,
      );
      if (metaMatch) {
        const key = normalizeKey(metaMatch[1]!);
        const val = metaMatch[2]!.trim();
        if (key === 'boicanh' || key === 'bg') {
          bgPreset = BG_ALIASES[normalizeKey(val)] ?? (toKebabId(val) || 'room');
        } else if (key === 'anhnen' || key === 'image') {
          bgImage = val;
        } else if (key === 'camera' || key === 'cam') {
          cameraRaw = val;
        } else if (key === 'cocanh' || key === 'size') {
          shotSizeRaw = val.toLowerCase();
        } else if (key === 'ban' || key === 'desk') {
          deskExplicit = /^(co|có|yes|true|1)$/i.test(val);
        } else if (key === 'den' || key === 'glow') {
          glowProp = /lamp|den|binh/i.test(val) ? 'lamp' : /amber|cam|lua/i.test(val) ? 'amber' : 'none';
        } else if (key === 'chuyencanh' || key === 'transition') {
          transitionRaw = val;
        }
        continue;
      }

      const speechMatch = /^([^:(\[]+?)(?:\s*[\(\[]([^)\]]+)[\)\]])?\s*:\s*(.+)$/.exec(item);
      if (speechMatch) {
        const speakerName = speechMatch[1]!.trim();
        const emotionRaw = speechMatch[2]?.trim();
        const text = speechMatch[3]!.trim();
        if (!text) continue;

        const charObj = ensureCharacter(speakerName);
        if (!shotSpeakers.includes(charObj.id)) {
          shotSpeakers.push(charObj.id);
        }
        dialogLines.push({
          speaker: charObj.id,
          text,
          emotion: parseEmotion(emotionRaw),
          pose: 'talk',
          pauseAfterMs: 250,
        });
      }
    }

    const slots: Array<'left' | 'center' | 'right'> =
      shotSpeakers.length <= 1 ? ['center'] : shotSpeakers.length === 2 ? ['left', 'right'] : ['left', 'center', 'right'];

    const characters = shotSpeakers.slice(0, 3).map((charId, cIdx) => {
      const slot = slots[cIdx] ?? 'center';
      return {
        characterId: charId,
        slot,
        facing: (slot === 'right' ? 'left' : 'right') as 'left' | 'right',
        scale: aspectRatio === '9:16' ? 1.0 : 0.9,
        initialPose: 'idle' as const,
        initialEmotion: 'neutral' as const,
      };
    });

    const shotSize: 'wide' | 'medium' | 'close-up' =
      shotSizeRaw === 'wide' || shotSizeRaw === 'close-up' || shotSizeRaw === 'medium'
        ? shotSizeRaw
        : idx % 3 === 0
          ? 'wide'
          : idx % 3 === 1
            ? 'medium'
            : 'close-up';
    const foregroundDesk =
      deskExplicit !== undefined ? deskExplicit : (bgPreset === 'room' || bgPreset === 'office') && shotSize !== 'wide';

    return {
      id: shotId,
      title: sec.heading,
      background: bgImage
        ? { kind: 'image-parallax', presetId: bgPreset, imagePath: bgImage, parallaxDepth: 0.35 }
        : { kind: 'svg-2d', presetId: bgPreset, parallaxDepth: 0.35 },
      camera: parseCamera(cameraRaw, idx),
      shotSize,
      foregroundDesk,
      glowProp,
      transition: parseTransition(transitionRaw),
      characters,
      lines: dialogLines,
      minDurationMs: 1800,
    };
  });

  return {
    script: {
      title: docTitle || 'Video mới',
      aspectRatio,
      music,
      musicVolume: 0.18,
      captionsEnabled: true,
      theme,
      shots,
    },
    characters: Array.from(charMap.values()),
  };
}
