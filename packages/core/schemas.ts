import { z } from 'zod';

export const KEBAB_ID_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const KebabIdSchema = z.string().regex(KEBAB_ID_REGEX, 'ID phải là kebab-case');
export const AspectRatioSchema = z.enum(['9:16', '16:9', '1:1']);
export type AspectRatio = z.infer<typeof AspectRatioSchema>;

export const ExportPresetSchema = z.enum(['final-1080p', 'draft-540p']);
export type ExportPreset = z.infer<typeof ExportPresetSchema>;

export function getStageDimensions(
  aspectRatio: AspectRatio = '9:16',
  preset: ExportPreset = 'final-1080p',
): { width: number; height: number } {
  if (aspectRatio === '16:9') {
    return preset === 'draft-540p' ? { width: 960, height: 540 } : { width: 1920, height: 1080 };
  }
  if (aspectRatio === '1:1') {
    return preset === 'draft-540p' ? { width: 540, height: 540 } : { width: 1080, height: 1080 };
  }
  return preset === 'draft-540p' ? { width: 540, height: 960 } : { width: 1080, height: 1920 };
}

export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);
export type Vec3 = z.infer<typeof Vec3Schema>;

export const LayoutModeSchema = z.enum([
  'diorama-room',
  'flyout-world',
  'split-compare',
  'infographic-stage',
  'palace-hall',
  'power-street',
  'living-room',
  'kitchen-room',
  'royal-bedroom',
  'dresser-closeup',
]);
export type LayoutMode = z.infer<typeof LayoutModeSchema>;

export const VisemeSchema = z.enum(['A', 'O', 'E', 'U', 'M', 'REST']);
export type Viseme = z.infer<typeof VisemeSchema>;

export const WordTimingSchema = z.object({
  word: z.string(),
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  viseme: VisemeSchema.default('A'),
});
export type WordTiming = z.infer<typeof WordTimingSchema>;

export const CharacterStyleSchema = z.enum([
  'bean-cartoon',
  'stickman',
  'chibi',
  'png-sprite',
  'cat-cartoon',
  'royal-guard',
]);
export type CharacterStyle = z.infer<typeof CharacterStyleSchema>;

export const EmotionSchema = z.enum([
  'neutral',
  'happy',
  'calm',
  'sad',
  'surprised',
  'angry',
  'thinking',
  'tired',
  'laugh',
  'sweat',
  'electrocuted',
  'shocked',
  'proud',
  'sleeping',
  'determined',
]);
export type Emotion = z.infer<typeof EmotionSchema>;

export const ShotSizeSchema = z.enum(['wide', 'medium', 'close-up']);
export type ShotSize = z.infer<typeof ShotSizeSchema>;

export const PoseSchema = z.enum([
  'idle',
  'talk',
  'point',
  'wave',
  'shrug',
  'walk-1',
  'walk-2',
  'sit',
  'think',
  'cheer',
  'kneel',
  'crank',
  'jump',
  'sit-armchair',
  'bed-rest',
  'guard-stand',
]);
export type Pose = z.infer<typeof PoseSchema>;

export const AgeGroupSchema = z.enum(['kid', 'teen', 'adult', 'elder']);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

export const HairStyleSchema = z.enum([
  'short',
  'spiky',
  'bob',
  'ponytail',
  'bun',
  'curly',
  'side-part',
  'bald',
]);
export type HairStyle = z.infer<typeof HairStyleSchema>;

export const TopStyleSchema = z.enum([
  'tshirt',
  'hoodie',
  'dress-shirt',
  'vest',
  'ao-dai',
  'ao-ba-ba',
  'apron',
  'lab-coat',
]);
export type TopStyle = z.infer<typeof TopStyleSchema>;

export const AccessorySchema = z.enum([
  'none',
  'glasses',
  'headset',
  'tie',
  'scarf',
  'bowtie',
]);
export type Accessory = z.infer<typeof AccessorySchema>;

export const CharacterSchema = z.object({
  id: KebabIdSchema,
  name: z.string().min(1).max(48),
  gender: z.enum(['male', 'female']).default('male'),
  style: CharacterStyleSchema.default('bean-cartoon'),
  voice: z.string().default('auto'),
  appearance: z
    .object({
      headColor: z.string().regex(HEX_COLOR_REGEX).default('#F6C99E'),
      shirtColor: z.string().regex(HEX_COLOR_REGEX).default('#1D4ED8'),
      pantsColor: z.string().regex(HEX_COLOR_REGEX).default('#1E293B'),
      outlineColor: z.string().regex(HEX_COLOR_REGEX).default('#111827'),
      hat: z.enum(['none', 'cap', 'beanie', 'non-la', 'crown', 'bearskin']).default('none'),
      hatColor: z.string().regex(HEX_COLOR_REGEX).default('#DC2626'),
      glasses: z.boolean().default(false),
      stickerOutline: z.boolean().default(true),
      ageGroup: AgeGroupSchema.optional(),
      hairStyle: HairStyleSchema.optional(),
      hairColor: z.string().regex(HEX_COLOR_REGEX).optional(),
      topStyle: TopStyleSchema.optional(),
      accessory: AccessorySchema.optional(),
      scarfColor: z.string().regex(HEX_COLOR_REGEX).optional(),
      apronColor: z.string().regex(HEX_COLOR_REGEX).optional(),
      furColor: z.string().regex(HEX_COLOR_REGEX).optional(),
    })
    .default({
      headColor: '#F6C99E',
      shirtColor: '#1D4ED8',
      pantsColor: '#1E293B',
      outlineColor: '#111827',
      hat: 'none',
      hatColor: '#DC2626',
      glasses: false,
      stickerOutline: true,
    }),
  /** Dùng khi style === 'png-sprite': map emotion/pose -> đường dẫn ảnh PNG tách nền */
  spriteMap: z.record(z.string(), z.string()).optional(),
});
export type Character = z.infer<typeof CharacterSchema>;

export const CameraMoveSchema = z.enum([
  'static',
  'pan-left',
  'pan-right',
  'zoom-in',
  'zoom-out',
  'push-in',
  'pull-out',
  'flyout',
  'shake',
  'track-target',
  'zoom-to-prop',
  'dolly-up',
  'crane-out',
]);
export type CameraMove = z.infer<typeof CameraMoveSchema>;

export const CameraRigSchema = z.object({
  preset: CameraMoveSchema.default('push-in'),
  from: Vec3Schema.default([0, 2.15, 6.2]),
  to: Vec3Schema.default([0, 2.05, 5.2]),
  target: Vec3Schema.default([0, 1.35, 0]),
  targetTo: Vec3Schema.optional(),
  fov: z.number().min(20).max(75).default(35),
  dof: z.boolean().default(false),
  dofFocusDistance: z.number().min(0.5).max(30).default(5.5),
});
export type CameraRig = z.infer<typeof CameraRigSchema>;

export const TransitionSchema = z.enum([
  'cut',
  'fade',
  'crossfade',
  'wipe-left',
  'wipe-right',
  'slide-left',
  'slide-right',
  'whip-pan',
]);
export type Transition = z.infer<typeof TransitionSchema>;

export const EasingSchema = z.enum([
  'linear',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'spring',
  'step',
]);
export type Easing = z.infer<typeof EasingSchema>;

export const KeyframeValueSchema = z.union([z.number(), z.string(), Vec3Schema]);
export type KeyframeValue = z.infer<typeof KeyframeValueSchema>;

export const KeyframePointSchema = z.object({
  timeSec: z.number().min(0),
  value: KeyframeValueSchema,
  easing: EasingSchema.optional(),
});
export type KeyframePoint = z.infer<typeof KeyframePointSchema>;

export const AnimationTrackSchema = z.object({
  id: z.string().min(1),
  targetType: z.enum(['actor', 'prop', 'camera', 'light']).default('actor'),
  targetId: z.string().min(1),
  property: z.enum(['position', 'rotation', 'scale', 'opacity', 'emissiveIntensity', 'emotion', 'pose']),
  startSec: z.number().min(0),
  endSec: z.number().min(0),
  from: KeyframeValueSchema.optional(),
  to: KeyframeValueSchema.optional(),
  easing: EasingSchema.default('ease-in-out'),
  loop: z.boolean().default(false),
  keyframes: z.array(KeyframePointSchema).optional(),
});
export type AnimationTrack = z.infer<typeof AnimationTrackSchema>;

export const SubtitleStyleSchema = z.object({
  uppercase: z.boolean().default(false),
  font: z.string().default('Be Vietnam Pro'),
  color: z.string().default('#FFFFFF'),
  highlightColor: z.string().default('#FFD166'),
  outlineColor: z.string().default('#090B10'),
  outlineWidth: z.number().min(0).max(8).default(2.5),
  position: z.enum(['bottom', 'center', 'top']).default('bottom'),
  animation: z.enum(['pop', 'fade', 'none']).default('pop'),
  maxWordsPerLine: z.number().int().min(1).max(12).optional(),
});
export type SubtitleStyle = z.infer<typeof SubtitleStyleSchema>;

export const BackgroundSourceSchema = z.object({
  kind: z.enum(['svg-2d', 'image-parallax']).default('svg-2d'),
  /** ID bối cảnh dựng sẵn (city, road, office, park, night, room...) */
  presetId: z.string().default('room'),
  /** Đường dẫn ảnh nền PNG/JPG khi dùng image-parallax */
  imagePath: z.string().optional(),
  /** Cường độ parallax 2.5D (0..1) */
  parallaxDepth: z.number().min(0).max(1).default(0.35),
});
export type BackgroundSource = z.infer<typeof BackgroundSourceSchema>;

export const LineSchema = z.object({
  speaker: KebabIdSchema,
  text: z.string().min(1).max(500),
  emotion: EmotionSchema.default('neutral'),
  pose: PoseSchema.optional(),
  pauseAfterMs: z.number().int().min(0).max(3000).default(250),
  explicitStartMs: z.number().int().min(0).optional(),
  explicitEndMs: z.number().int().min(0).optional(),
});
export type Line = z.infer<typeof LineSchema>;

export const ShotCharacterPlacementSchema = z.object({
  characterId: KebabIdSchema,
  slot: z.enum(['left', 'center', 'right']).default('center'),
  facing: z.enum(['left', 'right']).default('right'),
  scale: z.number().min(0.3).max(2.2).default(1),
  initialPose: PoseSchema.default('idle'),
  initialEmotion: EmotionSchema.default('neutral'),
});
export type ShotCharacterPlacement = z.infer<typeof ShotCharacterPlacementSchema>;

export const Actor3DSchema = z.object({
  id: z.string().min(1),
  characterId: KebabIdSchema,
  type: z.enum(['sticker-2d', 'png-sprite', 'rive-2d']).default('sticker-2d'),
  position: Vec3Schema.default([0, 0, -0.55]),
  rotation: Vec3Schema.optional(),
  scale: z.number().min(0.25).max(2.5).default(1),
  facing: z.enum(['left', 'right']).default('right'),
  emotion: EmotionSchema.default('neutral'),
  pose: PoseSchema.optional(),
  opacity: z.number().min(0).max(1).optional(),
  layer: z.number().int().optional(),
});
export type Actor3D = z.infer<typeof Actor3DSchema>;

export const PropModelSchema = z.enum([
  'workbench',
  'tesla-coil',
  'glow-flask',
  'desk-lamp',
  'copper-spool',
  'monitor',
  'bookshelf',
  'plant',
  'battery-pack',
  'chart-tower',
  'amber-stone',
  'sulfur-globe',
  'leyden-jar',
  'voltaic-pile',
  'magnet-generator',
  'steam-engine',
  'power-pole',
  'transformer-box',
  'armchair',
  'fridge',
  'royal-bed',
  'dresser',
  'wall-clock',
  'hanging-bulb',
  'picket-fence',
  'pedestal',
  'rug',
  'table-lamp',
  'glb',
]);
export type PropModel = z.infer<typeof PropModelSchema>;

export const Prop3DSchema = z.object({
  id: z.string().min(1),
  model: PropModelSchema,
  label: z.string().optional(),
  glbUrl: z.string().optional(),
  position: Vec3Schema.default([0, 0, 0]),
  rotation: Vec3Schema.default([0, 0, 0]),
  scale: z.number().min(0.1).max(6).default(1),
  emissiveColor: z.string().regex(HEX_COLOR_REGEX).optional(),
  emissiveIntensity: z.number().min(0).max(6).default(0),
  spinSpeed: z.number().min(-15).max(15).default(0),
  visible: z.boolean().default(true),
  layer: z.number().int().optional(),
});
export type Prop3D = z.infer<typeof Prop3DSchema>;

export const VfxTypeSchema = z.enum([
  'electric-spark',
  'cable-pulse',
  'particles',
  'ac-wave',
  'hum-rings',
  'steam-puff',
  'glow-aura',
  'shock-flash',
  'wire-glow',
]);
export type VfxType = z.infer<typeof VfxTypeSchema>;

export const VfxEventSchema = z.object({
  id: z.string().min(1),
  type: VfxTypeSchema,
  from: Vec3Schema.default([-0.9, 1.45, 0.55]),
  to: Vec3Schema.default([0.85, 1.55, 0.55]),
  color: z.string().regex(HEX_COLOR_REGEX).default('#FFE066'),
  startFrame: z.number().int().min(0).default(0),
  endFrame: z.number().int().min(1).default(120),
  intensity: z.number().min(0.2).max(6).default(2.4),
});
export type VfxEvent = z.infer<typeof VfxEventSchema>;

export const LightingOverrideSchema = z.object({
  ambientIntensity: z.number().min(0).max(3).optional(),
  keyIntensity: z.number().min(0).max(5).optional(),
  keyColor: z.string().regex(HEX_COLOR_REGEX).optional(),
  roomWarmth: z.number().min(0).max(2).optional(),
  dimFactor: z.number().min(0.05).max(2).optional(),
});
export type LightingOverride = z.infer<typeof LightingOverrideSchema>;

export const ShotSchema = z.object({
  id: z.string().min(1),
  title: z.string().default(''),
  layout: LayoutModeSchema.default('diorama-room'),
  background: BackgroundSourceSchema.default({ kind: 'svg-2d', presetId: 'room', parallaxDepth: 0.35 }),
  camera: CameraMoveSchema.default('push-in'),
  cameraRig: CameraRigSchema.optional(),
  shotSize: ShotSizeSchema.default('medium'),
  foregroundDesk: z.boolean().default(false),
  glowProp: z.enum(['none', 'amber', 'lamp']).default('none'),
  transition: TransitionSchema.default('cut'),
  transitionDurationMs: z.number().int().min(0).max(2000).optional(),
  lightingOverride: LightingOverrideSchema.optional(),
  characters: z.array(ShotCharacterPlacementSchema).default([]),
  actors: z.array(Actor3DSchema).default([]),
  props: z.array(Prop3DSchema).default([]),
  vfx: z.array(VfxEventSchema).default([]),
  animations: z.array(AnimationTrackSchema).optional(),
  lines: z.array(LineSchema).default([]),
  minDurationMs: z.number().int().min(300).max(60000).default(1800),
  explicitDurationMs: z.number().int().min(300).max(60000).optional(),
});
export type Shot = z.infer<typeof ShotSchema>;

export const ScriptSchema = z.object({
  title: z.string().min(1),
  aspectRatio: AspectRatioSchema.default('9:16'),
  music: z.string().default('lofi'),
  musicVolume: z.number().min(0).max(1).default(0.18),
  captionsEnabled: z.boolean().default(true),
  subtitleStyle: SubtitleStyleSchema.optional(),
  theme: z.string().default('science-lab'),
  shots: z.array(ShotSchema).min(1),
});
export type Script = z.infer<typeof ScriptSchema>;

export const AudioLineMetaSchema = z.object({
  key: z.string().min(1),
  shotId: z.string(),
  lineIndex: z.number().int().min(0),
  wavPath: z.string(),
  audioUrl: z.string().optional(),
  durationMs: z.number().int().min(100),
  envelope: z.array(z.number().min(0).max(1)).default([]),
  envelopeWindowMs: z.number().int().min(10).default(40),
  words: z.array(WordTimingSchema).optional(),
});
export type AudioLineMeta = z.infer<typeof AudioLineMetaSchema>;

export const TimelineLineSchema = z.object({
  key: z.string(),
  speaker: KebabIdSchema,
  text: z.string(),
  emotion: EmotionSchema,
  pose: PoseSchema,
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  durationMs: z.number().int().min(1),
  envelope: z.array(z.number()),
  envelopeWindowMs: z.number().int(),
  words: z.array(WordTimingSchema).default([]),
  audioUrl: z.string().optional(),
});
export type TimelineLine = z.infer<typeof TimelineLineSchema>;

export const TimelineShotSchema = z.object({
  id: z.string(),
  index: z.number().int().min(0),
  title: z.string().default(''),
  layout: LayoutModeSchema.default('diorama-room'),
  transition: TransitionSchema.default('cut'),
  transitionDurationMs: z.number().int().min(0).max(2000).default(300),
  lightingOverride: LightingOverrideSchema.optional(),
  cameraRig: CameraRigSchema.optional(),
  actors: z.array(Actor3DSchema).default([]),
  props: z.array(Prop3DSchema).default([]),
  vfx: z.array(VfxEventSchema).default([]),
  animations: z.array(AnimationTrackSchema).default([]),
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  durationMs: z.number().int().min(1),
  startFrame: z.number().int().min(0),
  endFrame: z.number().int().min(0),
  lines: z.array(TimelineLineSchema),
});
export type TimelineShot = z.infer<typeof TimelineShotSchema>;

export const TimelineSchema = z.object({
  fps: z.number().int().min(12).max(60).default(30),
  width: z.number().int().min(360).max(2160),
  height: z.number().int().min(360).max(3840),
  aspectRatio: AspectRatioSchema.default('9:16'),
  theme: z.string().default('science-lab'),
  subtitleStyle: SubtitleStyleSchema.optional(),
  totalDurationMs: z.number().int().min(1),
  totalFrames: z.number().int().min(1),
  shots: z.array(TimelineShotSchema),
});
export type Timeline = z.infer<typeof TimelineSchema>;

export const ThemePackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  colors: z.object({
    primary: z.string().regex(HEX_COLOR_REGEX),
    accent: z.string().regex(HEX_COLOR_REGEX),
    background: z.string().regex(HEX_COLOR_REGEX),
    fog: z.string().regex(HEX_COLOR_REGEX),
    floor: z.string().regex(HEX_COLOR_REGEX),
    wall: z.string().regex(HEX_COLOR_REGEX),
    captionStroke: z.string().regex(HEX_COLOR_REGEX),
    captionHighlight: z.string().regex(HEX_COLOR_REGEX),
  }),
  lighting: z.object({
    ambient: z.number().min(0).max(2),
    hemiSky: z.string().regex(HEX_COLOR_REGEX),
    hemiGround: z.string().regex(HEX_COLOR_REGEX),
    hemiIntensity: z.number().min(0).max(2),
    keyColor: z.string().regex(HEX_COLOR_REGEX),
    keyIntensity: z.number().min(0).max(4),
    rimColor: z.string().regex(HEX_COLOR_REGEX),
    rimIntensity: z.number().min(0).max(3),
  }),
  postprocessing: z.object({
    bloomIntensity: z.number().min(0).max(3),
    bloomThreshold: z.number().min(0).max(2),
    dofFocusDistance: z.number().min(0.5).max(30),
    vignette: z.number().min(0).max(1),
  }),
});
export type ThemePack = z.infer<typeof ThemePackSchema>;

export const CriticCheckSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(['pass', 'warn', 'fail']),
  detail: z.string(),
});
export type CriticCheck = z.infer<typeof CriticCheckSchema>;

export const CriticReportSchema = z.object({
  passed: z.boolean(),
  score: z.number().min(0).max(100),
  shotCount: z.number().int().min(0),
  totalDurationSec: z.number().min(0),
  checks: z.array(CriticCheckSchema),
});
export type CriticReport = z.infer<typeof CriticReportSchema>;

export const ProjectSchema = z.object({
  id: KebabIdSchema,
  name: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  preset: ExportPresetSchema.default('final-1080p'),
  fps: z.number().int().min(12).max(60).default(30),
  characters: z.array(CharacterSchema),
  script: ScriptSchema,
  audioMap: z.record(z.string(), AudioLineMetaSchema).default({}),
});
export type Project = z.infer<typeof ProjectSchema>;
