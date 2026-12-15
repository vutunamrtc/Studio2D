import { parse as parseYaml } from 'yaml';
import {
  AspectRatioSchema,
  CameraMoveSchema,
  CharacterStyleSchema,
  EmotionSchema,
  LayoutModeSchema,
  PropModelSchema,
  TransitionSchema,
  VfxTypeSchema,
  type Actor3D,
  type AspectRatio,
  type CameraMove,
  type Character,
  type CharacterStyle,
  type Emotion,
  type LayoutMode,
  type Line,
  type Prop3D,
  type PropModel,
  type Script,
  type Shot,
  type Transition,
  type VfxEvent,
  type VfxType,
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

const LAYOUT_ALIASES: Record<string, LayoutMode> = {
  diorama: 'diorama-room',
  dioramaroom: 'diorama-room',
  phong: 'diorama-room',
  room: 'diorama-room',
  flyout: 'flyout-world',
  flyoutworld: 'flyout-world',
  bayra: 'flyout-world',
  toancanh: 'flyout-world',
  split: 'split-compare',
  splitcompare: 'split-compare',
  sosanh: 'split-compare',
  infographic: 'infographic-stage',
  infographicstage: 'infographic-stage',
  bieudo: 'infographic-stage',
};

const PROP_ALIASES: Record<string, PropModel> = {
  ban: 'workbench',
  workbench: 'workbench',
  tesla: 'tesla-coil',
  teslacoil: 'tesla-coil',
  cuonday: 'copper-spool',
  copperspool: 'copper-spool',
  spool: 'copper-spool',
  binh: 'glow-flask',
  flask: 'glow-flask',
  glowflask: 'glow-flask',
  den: 'desk-lamp',
  lamp: 'desk-lamp',
  desklamp: 'desk-lamp',
  manhinh: 'monitor',
  monitor: 'monitor',
  kesach: 'bookshelf',
  bookshelf: 'bookshelf',
  cay: 'plant',
  plant: 'plant',
  pin: 'battery-pack',
  battery: 'battery-pack',
  batterypack: 'battery-pack',
  bieudo: 'chart-tower',
  chart: 'chart-tower',
  charttower: 'chart-tower',
};

const VFX_ALIASES: Record<string, VfxType> = {
  spark: 'electric-spark',
  electricspark: 'electric-spark',
  tiadien: 'electric-spark',
  dien: 'electric-spark',
  pulse: 'cable-pulse',
  cablepulse: 'cable-pulse',
  daydien: 'cable-pulse',
  particles: 'particles',
  hat: 'particles',
  tialua: 'particles',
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
    const cleaned = raw.trim().toLowerCase();
    const parsed = CameraMoveSchema.safeParse(cleaned);
    if (parsed.success) return parsed.data;
    const norm = normalizeKey(cleaned);
    if (norm === 'pushin' || norm === 'tienvao') return 'push-in';
    if (norm === 'pullout' || norm === 'luira') return 'pull-out';
    if (norm === 'flyout' || norm === 'bayra') return 'flyout';
    if (norm === 'rung' || norm === 'giat') return 'shake';
  }
  const cycle: CameraMove[] = ['push-in', 'pan-right', 'static', 'pan-left'];
  return cycle[fallbackIdx % cycle.length]!;
}

function parseLayout(raw?: string, fallback: LayoutMode = 'diorama-room'): LayoutMode {
  if (!raw) return fallback;
  const direct = LayoutModeSchema.safeParse(raw.trim().toLowerCase());
  if (direct.success) return direct.data;
  const alias = LAYOUT_ALIASES[normalizeKey(raw)];
  return alias ?? fallback;
}

function parseTransition(raw?: string): Transition {
  if (!raw) return 'cut';
  const parsed = TransitionSchema.safeParse(raw.trim().toLowerCase());
  return parsed.success ? parsed.data : 'cut';
}

function buildPropsForShot(params: {
  shotId: string;
  layout: LayoutMode;
  foregroundDesk: boolean;
  glowProp: 'none' | 'amber' | 'lamp';
  explicitProps: PropModel[];
  theme: string;
}): Prop3D[] {
  const { shotId, layout, foregroundDesk, glowProp, explicitProps, theme } = params;
  const props: Prop3D[] = [];

  if (layout === 'split-compare') {
    props.push(
      {
        id: `${shotId}-prop-left`,
        model: explicitProps[0] ?? 'copper-spool',
        label: 'Trạng thái A',
        position: [-1.45, 0.82, 0.45],
        rotation: [0, 0.25, 0],
        scale: 1.05,
        emissiveColor: '#38BDF8',
        emissiveIntensity: 0.4,
        spinSpeed: 0.8,
        visible: true,
      },
      {
        id: `${shotId}-prop-right`,
        model: explicitProps[1] ?? 'glow-flask',
        label: 'Trạng thái B',
        position: [1.45, 0.82, 0.45],
        rotation: [0, -0.25, 0],
        scale: 1.08,
        emissiveColor: '#FFD166',
        emissiveIntensity: 2.2,
        spinSpeed: 0,
        visible: true,
      },
    );
    return props;
  }

  if (layout === 'infographic-stage') {
    props.push(
      {
        id: `${shotId}-chart-1`,
        model: 'chart-tower',
        label: 'Hiệu suất',
        position: [1.55, 0, -0.2],
        rotation: [0, -0.35, 0],
        scale: 1.0,
        emissiveColor: '#22D3EE',
        emissiveIntensity: 1.2,
        spinSpeed: 0,
        visible: true,
      },
      {
        id: `${shotId}-prop-accent`,
        model: explicitProps[0] ?? 'battery-pack',
        position: [-1.6, 0, 0.1],
        rotation: [0, 0.35, 0],
        scale: 1.0,
        emissiveColor: '#FFD166',
        emissiveIntensity: 1.4,
        spinSpeed: 0,
        visible: true,
      },
    );
    return props;
  }

  // diorama-room & flyout-world
  if (foregroundDesk || explicitProps.length > 0 || glowProp !== 'none') {
    props.push({
      id: `${shotId}-workbench`,
      model: 'workbench',
      position: [0, 0, 0.55],
      rotation: [0, 0, 0],
      scale: 1.0,
      emissiveIntensity: 0,
      spinSpeed: 0,
      visible: true,
    });
  }

  const deskY = 0.86;
  const tableItems: PropModel[] = explicitProps.filter((p) => p !== 'workbench' && p !== 'bookshelf' && p !== 'plant');

  if (tableItems.length === 0) {
    if (glowProp === 'lamp') {
      tableItems.push('desk-lamp', 'glow-flask');
    } else if (glowProp === 'amber') {
      tableItems.push('glow-flask', 'copper-spool');
    } else if (theme === 'modern-office') {
      tableItems.push('monitor', 'desk-lamp');
    } else if (foregroundDesk) {
      tableItems.push('glow-flask', 'copper-spool');
    }
  }

  const slotPositions: Array<[number, number, number]> = [
    [-0.95, deskY, 0.62],
    [0.92, deskY, 0.58],
    [0.0, deskY, 0.78],
  ];

  tableItems.slice(0, 3).forEach((model, idx) => {
    const isGlowing = model === 'glow-flask' || model === 'desk-lamp' || model === 'tesla-coil';
    props.push({
      id: `${shotId}-prop-${idx}`,
      model,
      position: slotPositions[idx]!,
      rotation: [0, idx === 0 ? 0.32 : -0.28, 0],
      scale: 1.0,
      emissiveColor: model === 'tesla-coil' ? '#67E8F9' : '#FFD166',
      emissiveIntensity: isGlowing ? 2.2 : 0.2,
      spinSpeed: model === 'copper-spool' ? 1.8 : 0,
      visible: true,
    });
  });

  // Back room props for silhouette richness
  props.push({
    id: `${shotId}-bookshelf`,
    model: 'bookshelf',
    position: [-2.35, 0, -1.75],
    rotation: [0, 0.22, 0],
    scale: 1.0,
    emissiveIntensity: 0,
    spinSpeed: 0,
    visible: true,
  });
  props.push({
    id: `${shotId}-plant`,
    model: 'plant',
    position: [2.25, 0, -1.55],
    rotation: [0, -0.3, 0],
    scale: 1.0,
    emissiveIntensity: 0,
    spinSpeed: 0,
    visible: true,
  });

  return props;
}

function buildVfxForShot(shotId: string, vfxList: VfxType[], props: Prop3D[]): VfxEvent[] {
  if (vfxList.length === 0) return [];
  const leftProp = props.find((p) => p.position[0] < -0.2 && p.position[1] > 0.5);
  const rightProp = props.find((p) => p.position[0] > 0.2 && p.position[1] > 0.5);
  const fromPos: [number, number, number] = leftProp
    ? [leftProp.position[0], leftProp.position[1] + 0.55, leftProp.position[2]]
    : [-0.95, 1.38, 0.62];
  const toPos: [number, number, number] = rightProp
    ? [rightProp.position[0], rightProp.position[1] + 0.55, rightProp.position[2]]
    : [0.92, 1.38, 0.58];

  return vfxList.map((type, idx) => ({
    id: `${shotId}-vfx-${idx}`,
    type,
    from: fromPos,
    to: toPos,
    color: type === 'electric-spark' ? '#7DD3FC' : type === 'cable-pulse' ? '#FFD166' : '#FDE047',
    startFrame: 0,
    endFrame: 240,
    intensity: type === 'electric-spark' ? 3.2 : 2.2,
  }));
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
  const theme = typeof frontmatter.theme === 'string' ? frontmatter.theme : 'science-lab';
  const defaultLayout = parseLayout(typeof frontmatter.layout === 'string' ? frontmatter.layout : undefined, 'diorama-room');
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
    let layoutRaw: string | undefined;
    let deskExplicit: boolean | undefined;
    let dofExplicit: boolean | undefined;
    let glowProp: 'none' | 'amber' | 'lamp' = 'none';
    const explicitProps: PropModel[] = [];
    const explicitVfx: VfxType[] = [];
    const dialogLines: Line[] = [];
    const shotSpeakers: string[] = [];

    for (const item of sec.lines) {
      const metaMatch =
        /^(bối cảnh|boi canh|bg|ảnh nền|anh nen|image|camera|cam|cỡ cảnh|co canh|size|bàn|ban|desk|đèn|den|glow|chuyển cảnh|transition|bố cục|bo cuc|layout|đạo cụ|dao cu|props|hiệu ứng|hieu ung|vfx|dof|chiều sâu|chieu sau)\s*:\s*(.+)$/i.exec(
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
        } else if (key === 'bococ' || key === 'bocuc' || key === 'layout') {
          layoutRaw = val;
        } else if (key === 'dof' || key === 'chieusau') {
          dofExplicit = /^(co|có|yes|true|1|on)$/i.test(val);
        } else if (key === 'daocu' || key === 'props') {
          val.split(',').forEach((chunk) => {
            const cleaned = chunk.trim().toLowerCase();
            const parsed = PropModelSchema.safeParse(cleaned);
            if (parsed.success) {
              explicitProps.push(parsed.data);
            } else {
              const alias = PROP_ALIASES[normalizeKey(cleaned)];
              if (alias) explicitProps.push(alias);
            }
          });
        } else if (key === 'hieuung' || key === 'vfx') {
          val.split(',').forEach((chunk) => {
            const cleaned = chunk.trim().toLowerCase();
            const parsed = VfxTypeSchema.safeParse(cleaned);
            if (parsed.success) {
              explicitVfx.push(parsed.data);
            } else {
              const alias = VFX_ALIASES[normalizeKey(cleaned)];
              if (alias) explicitVfx.push(alias);
            }
          });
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

    const camera = parseCamera(cameraRaw, idx);
    const layout = parseLayout(layoutRaw, camera === 'flyout' ? 'flyout-world' : defaultLayout);
    const foregroundDesk =
      deskExplicit !== undefined ? deskExplicit : (bgPreset === 'room' || bgPreset === 'office') && shotSize !== 'wide';

    const props = buildPropsForShot({
      shotId,
      layout,
      foregroundDesk,
      glowProp,
      explicitProps,
      theme,
    });

    // Tự động kích hoạt hiệu ứng tia điện nếu kịch bản nhắc tới điện / tĩnh điện mà chưa khai báo VFX
    if (explicitVfx.length === 0 && (glowProp === 'lamp' || explicitProps.includes('tesla-coil'))) {
      const joinedText = dialogLines.map((l) => l.text).join(' ');
      if (/tĩnh điện|tia sáng|phát ra điện|dòng điện|sợi dây/i.test(joinedText)) {
        explicitVfx.push('electric-spark', 'cable-pulse');
      }
    }
    const vfx = buildVfxForShot(shotId, explicitVfx, props);

    const xBySlot: Record<'left' | 'center' | 'right', number> = {
      left: -1.15,
      center: 0,
      right: 1.15,
    };
    const actors: Actor3D[] = characters.map((pl) => {
      const charObj = charMap.get(pl.characterId);
      const zPos = layout === 'split-compare' ? -0.9 : foregroundDesk ? -0.35 : -0.15;
      return {
        id: `${shotId}-${pl.characterId}`,
        characterId: pl.characterId,
        type: charObj?.style === 'png-sprite' ? 'png-sprite' : 'sticker-2d',
        position: [xBySlot[pl.slot], 0, zPos],
        scale: pl.scale,
        facing: pl.facing,
        emotion: pl.initialEmotion,
      };
    });

    return {
      id: shotId,
      title: sec.heading,
      layout,
      background: bgImage
        ? { kind: 'image-parallax', presetId: bgPreset, imagePath: bgImage, parallaxDepth: 0.35 }
        : { kind: 'svg-2d', presetId: bgPreset, parallaxDepth: 0.35 },
      camera,
      cameraRig:
        dofExplicit !== undefined
          ? {
              preset: camera,
              from: [0, 2.2, 6.0],
              to: [0, 2.0, 5.1],
              target: [0, aspectRatio === '9:16' ? 0.92 : 1.25, 0],
              fov: 35,
              dof: dofExplicit,
              dofFocusDistance: 5.2,
            }
          : undefined,
      shotSize,
      foregroundDesk,
      glowProp,
      transition: parseTransition(transitionRaw),
      characters,
      actors,
      props,
      vfx,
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
