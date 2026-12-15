import { z } from 'zod';

export const KEBAB_ID_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const KebabIdSchema = z.string().regex(KEBAB_ID_REGEX, 'ID phải là kebab-case');
export const AspectRatioSchema = z.enum(['9:16', '16:9']);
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
  return preset === 'draft-540p' ? { width: 540, height: 960 } : { width: 1080, height: 1920 };
}

export const CharacterStyleSchema = z.enum(['bean-cartoon', 'stickman', 'chibi', 'png-sprite']);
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
]);
export type Pose = z.infer<typeof PoseSchema>;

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
      hat: z.enum(['none', 'cap', 'beanie', 'non-la', 'crown']).default('none'),
      hatColor: z.string().regex(HEX_COLOR_REGEX).default('#DC2626'),
      glasses: z.boolean().default(false),
      stickerOutline: z.boolean().default(true),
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
  'shake',
]);
export type CameraMove = z.infer<typeof CameraMoveSchema>;

export const TransitionSchema = z.enum(['cut', 'fade', 'wipe-left', 'wipe-right', 'whip-pan']);
export type Transition = z.infer<typeof TransitionSchema>;

export const BackgroundSourceSchema = z.object({
  kind: z.enum(['svg-2d', 'image-parallax']).default('svg-2d'),
  /** ID bối cảnh dựng sẵn (city, road, office, park, night, room...) */
  presetId: z.string().default('city'),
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
});
export type Line = z.infer<typeof LineSchema>;

export const ShotCharacterPlacementSchema = z.object({
  characterId: KebabIdSchema,
  slot: z.enum(['left', 'center', 'right']).default('center'),
  facing: z.enum(['left', 'right']).default('right'),
  scale: z.number().min(0.5).max(1.8).default(1),
  initialPose: PoseSchema.default('idle'),
  initialEmotion: EmotionSchema.default('neutral'),
});
export type ShotCharacterPlacement = z.infer<typeof ShotCharacterPlacementSchema>;

export const ShotSchema = z.object({
  id: z.string().min(1),
  title: z.string().default(''),
  background: BackgroundSourceSchema.default({ kind: 'svg-2d', presetId: 'room', parallaxDepth: 0.35 }),
  camera: CameraMoveSchema.default('zoom-in'),
  shotSize: ShotSizeSchema.default('medium'),
  foregroundDesk: z.boolean().default(false),
  glowProp: z.enum(['none', 'amber', 'lamp']).default('none'),
  transition: TransitionSchema.default('cut'),
  characters: z.array(ShotCharacterPlacementSchema).default([]),
  lines: z.array(LineSchema).default([]),
  minDurationMs: z.number().int().min(800).max(30000).default(1800),
});
export type Shot = z.infer<typeof ShotSchema>;

export const ScriptSchema = z.object({
  title: z.string().min(1),
  aspectRatio: AspectRatioSchema.default('9:16'),
  music: z.string().default('lofi'),
  musicVolume: z.number().min(0).max(1).default(0.18),
  captionsEnabled: z.boolean().default(true),
  theme: z.string().default('studio'),
  shots: z.array(ShotSchema).min(1),
});
export type Script = z.infer<typeof ScriptSchema>;

export const AudioLineMetaSchema = z.object({
  key: z.string().min(1),
  shotId: z.string(),
  lineIndex: z.number().int().min(0),
  wavPath: z.string(),
  durationMs: z.number().int().min(100),
  envelope: z.array(z.number().min(0).max(1)).default([]),
  envelopeWindowMs: z.number().int().min(10).default(40),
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
});
export type TimelineLine = z.infer<typeof TimelineLineSchema>;

export const TimelineShotSchema = z.object({
  id: z.string(),
  index: z.number().int().min(0),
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
  totalDurationMs: z.number().int().min(1),
  totalFrames: z.number().int().min(1),
  shots: z.array(TimelineShotSchema),
});
export type Timeline = z.infer<typeof TimelineSchema>;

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
