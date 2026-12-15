import { z } from 'zod';
import {
  AnimationTrackSchema,
  AspectRatioSchema,
  CameraMoveSchema,
  CharacterStyleSchema,
  EasingSchema,
  EmotionSchema,
  HEX_COLOR_REGEX,
  KebabIdSchema,
  LayoutModeSchema,
  LightingOverrideSchema,
  PoseSchema,
  PropModelSchema,
  TransitionSchema,
  Vec3Schema,
  VfxTypeSchema,
} from '../core/index.js';

export const BLUEPRINT_SPEC_VERSION = '1.0';

export const ProvenanceTagSchema = z.enum(['observed', 'inferred', 'edited']);
export type ProvenanceTag = z.infer<typeof ProvenanceTagSchema>;

export const BlueprintMetadataSchema = z.object({
  blueprintVersion: z.string().default(BLUEPRINT_SPEC_VERSION),
  projectName: z.string().min(1),
  title: z.string().min(1),
  sourceVideo: z.string().optional(),
  durationSec: z.number().positive(),
  width: z.number().int().min(160).max(3840).default(1080),
  height: z.number().int().min(160).max(3840).default(1920),
  fps: z.number().min(12).max(60).default(30),
  aspectRatio: AspectRatioSchema.default('9:16'),
  audio: z
    .object({
      sampleRate: z.number().int().default(44100),
      channels: z.number().int().default(2),
      hasVoiceOver: z.boolean().default(true),
      hasBackgroundMusic: z.boolean().default(true),
      hasSfx: z.boolean().default(true),
      extractedAudioPath: z.string().optional(),
    })
    .default({
      sampleRate: 44100,
      channels: 2,
      hasVoiceOver: true,
      hasBackgroundMusic: true,
      hasSfx: true,
    }),
});
export type BlueprintMetadata = z.infer<typeof BlueprintMetadataSchema>;

export const BlueprintGlobalStyleSchema = z.object({
  artStyle: z.string().default('2.5D diorama cutout characters with white sticker outline in warm lit 3D room'),
  theme: z.string().default('warm-diorama'),
  colorPalette: z.array(z.string().regex(HEX_COLOR_REGEX)).min(1).default(['#7C4B24', '#FFB703', '#38BDF8', '#1D4ED8', '#0A1026']),
  characterStyle: z.string().default('bean-cartoon-sticker'),
  backgroundStyle: z.string().default('3d-cutaway-diorama'),
  lighting: z.string().default('warm-key-cool-night-rim'),
  consistencyRules: z.array(z.string()).default([
    'Preserve white sticker outline around all 2D cutout characters',
    'Keep bottom 22% safe zone clear for centered bold subtitles in 9:16',
    'Match deterministic frame timing to audio and scene cut boundaries',
  ]),
});
export type BlueprintGlobalStyle = z.infer<typeof BlueprintGlobalStyleSchema>;

export const BlueprintAssetEntrySchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['character', 'background', 'prop', 'image', 'audio', 'font']),
  label: z.string().min(1),
  source: z.string().min(1), // e.g. procedural://prop/leyden-jar or /workspace/... or /public/assets/...
  required: z.boolean().default(true),
  provenance: ProvenanceTagSchema.default('inferred'),
  notes: z.string().optional(),
});
export type BlueprintAssetEntry = z.infer<typeof BlueprintAssetEntrySchema>;

export const BlueprintAssetManifestSchema = z.object({
  characters: z.array(BlueprintAssetEntrySchema).default([]),
  backgrounds: z.array(BlueprintAssetEntrySchema).default([]),
  props: z.array(BlueprintAssetEntrySchema).default([]),
  images: z.array(BlueprintAssetEntrySchema).default([]),
  audio: z.array(BlueprintAssetEntrySchema).default([]),
  fonts: z.array(BlueprintAssetEntrySchema).default([]),
});
export type BlueprintAssetManifest = z.infer<typeof BlueprintAssetManifestSchema>;

export const BlueprintCharacterDefSchema = z.object({
  id: KebabIdSchema,
  name: z.string().min(1),
  assetId: z.string().optional(),
  gender: z.enum(['male', 'female']).default('male'),
  style: CharacterStyleSchema.default('bean-cartoon'),
  voice: z.string().default('auto'),
  visualDescription: z.string().default(''),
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
  defaultPosition: Vec3Schema.default([0, 0, -0.3]),
  defaultScale: z.number().min(0.25).max(2.5).default(1),
  defaultPose: PoseSchema.default('idle'),
  expressions: z.array(EmotionSchema).default(['neutral', 'happy', 'surprised']),
  availableAnimations: z.array(z.string()).default(['idle-bob', 'talk-cycle', 'squash-pop']),
  provenance: ProvenanceTagSchema.default('inferred'),
});
export type BlueprintCharacterDef = z.infer<typeof BlueprintCharacterDefSchema>;

export const BlueprintSceneCharacterSchema = z.object({
  actorId: z.string().min(1),
  characterId: KebabIdSchema,
  position: Vec3Schema.default([0, 0, -0.35]),
  rotation: Vec3Schema.optional(),
  scale: z.number().min(0.25).max(2.5).default(1),
  facing: z.enum(['left', 'right']).default('right'),
  pose: PoseSchema.default('idle'),
  emotion: EmotionSchema.default('neutral'),
  opacity: z.number().min(0).max(1).default(1),
  layer: z.number().int().default(1),
});
export type BlueprintSceneCharacter = z.infer<typeof BlueprintSceneCharacterSchema>;

export const BlueprintSceneObjectSchema = z.object({
  id: z.string().min(1),
  assetId: z.string().optional(),
  model: PropModelSchema,
  label: z.string().optional(),
  position: Vec3Schema.default([0, 0, 0.5]),
  rotation: Vec3Schema.default([0, 0, 0]),
  scale: z.number().min(0.1).max(6).default(1),
  emissiveColor: z.string().regex(HEX_COLOR_REGEX).optional(),
  emissiveIntensity: z.number().min(0).max(6).default(0),
  spinSpeed: z.number().min(-15).max(15).default(0),
  visible: z.boolean().default(true),
  layer: z.number().int().default(1),
});
export type BlueprintSceneObject = z.infer<typeof BlueprintSceneObjectSchema>;

export const BlueprintSceneVfxSchema = z.object({
  id: z.string().min(1),
  type: VfxTypeSchema,
  from: Vec3Schema.default([-0.6, 1.2, 0.5]),
  to: Vec3Schema.default([0.6, 1.3, 0.5]),
  color: z.string().regex(HEX_COLOR_REGEX).default('#FFE066'),
  startSec: z.number().min(0).default(0),
  endSec: z.number().positive().default(3),
  intensity: z.number().min(0.2).max(6).default(2.4),
});
export type BlueprintSceneVfx = z.infer<typeof BlueprintSceneVfxSchema>;

export const BlueprintSceneCameraSchema = z.object({
  preset: CameraMoveSchema.default('push-in'),
  from: Vec3Schema.default([0, 2.15, 6.2]),
  to: Vec3Schema.default([0, 2.0, 5.2]),
  target: Vec3Schema.default([0, 0.95, 0]),
  targetTo: Vec3Schema.optional(),
  fov: z.number().min(20).max(75).default(36),
  dof: z.boolean().default(false),
  dofFocusDistance: z.number().min(0.5).max(30).default(5.5),
});
export type BlueprintSceneCamera = z.infer<typeof BlueprintSceneCameraSchema>;

export const BlueprintSceneDefSchema = z.object({
  id: z.string().min(1),
  title: z.string().default(''),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  durationSec: z.number().positive(),
  layout: LayoutModeSchema.default('diorama-room'),
  backgroundAssetId: z.string().optional(),
  backgroundPreset: z.string().default('room'),
  camera: BlueprintSceneCameraSchema.default({
    preset: 'push-in',
    from: [0, 2.15, 6.2],
    to: [0, 2.0, 5.2],
    target: [0, 0.95, 0],
    fov: 36,
    dof: false,
    dofFocusDistance: 5.5,
  }),
  lighting: LightingOverrideSchema.optional(),
  layers: z.array(z.string()).default(['background', 'midground-props', 'characters', 'vfx', 'captions']),
  characters: z.array(BlueprintSceneCharacterSchema).default([]),
  objects: z.array(BlueprintSceneObjectSchema).default([]),
  vfx: z.array(BlueprintSceneVfxSchema).default([]),
  transition: TransitionSchema.default('cut'),
  transitionDurationSec: z.number().min(0).max(2).default(0.25),
  notes: z.string().optional(),
  provenance: z
    .object({
      timing: ProvenanceTagSchema.default('observed'),
      visuals: ProvenanceTagSchema.default('inferred'),
      camera: ProvenanceTagSchema.default('inferred'),
      confidence: z.number().min(0).max(1).default(0.85),
    })
    .default({
      timing: 'observed',
      visuals: 'inferred',
      camera: 'inferred',
      confidence: 0.85,
    }),
});
export type BlueprintSceneDef = z.infer<typeof BlueprintSceneDefSchema>;

export const BlueprintAnimationEventSchema = AnimationTrackSchema.extend({
  sceneId: z.string().min(1),
  easing: EasingSchema.default('ease-in-out'),
});
export type BlueprintAnimationEvent = z.infer<typeof BlueprintAnimationEventSchema>;

export const BlueprintAudioEventSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['voice-over', 'dialogue', 'music', 'sfx']),
  assetId: z.string().optional(),
  speaker: KebabIdSchema.optional(),
  sceneId: z.string().optional(),
  text: z.string().optional(),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  volume: z.number().min(0).max(2).default(1),
  fadeInSec: z.number().min(0).max(10).default(0),
  fadeOutSec: z.number().min(0).max(10).default(0),
  provenance: ProvenanceTagSchema.default('observed'),
});
export type BlueprintAudioEvent = z.infer<typeof BlueprintAudioEventSchema>;

export const BlueprintSubtitleEventSchema = z.object({
  id: z.string().min(1),
  sceneId: z.string().optional(),
  speaker: KebabIdSchema.optional(),
  text: z.string().min(1),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  position: z.enum(['bottom', 'center', 'top']).default('bottom'),
  font: z.string().default('Be Vietnam Pro'),
  fontSize: z.number().min(12).max(120).default(56),
  color: z.string().default('#FFFFFF'),
  outlineColor: z.string().default('#000000'),
  outlineWidth: z.number().min(0).max(10).default(3.5),
  shadow: z.string().default('0 4px 12px rgba(0,0,0,0.92)'),
  uppercase: z.boolean().default(true),
  animation: z.enum(['pop', 'fade', 'none']).default('pop'),
});
export type BlueprintSubtitleEvent = z.infer<typeof BlueprintSubtitleEventSchema>;

export const BlueprintRenderingConfigSchema = z.object({
  width: z.number().int().min(160).max(3840).default(1080),
  height: z.number().int().min(160).max(3840).default(1920),
  fps: z.number().int().min(12).max(60).default(30),
  codec: z.enum(['h264', 'libx264', 'vp9', 'av1']).default('libx264'),
  bitrate: z.string().default('4500k'),
  format: z.enum(['mp4', 'webm']).default('mp4'),
  audioCodec: z.enum(['aac', 'opus']).default('aac'),
  audioBitrate: z.string().default('192k'),
  preset: z.enum(['draft-540p', 'final-1080p']).default('final-1080p'),
});
export type BlueprintRenderingConfig = z.infer<typeof BlueprintRenderingConfigSchema>;

export const BlueprintValidationRulesSchema = z.object({
  requireAssetResolution: z.boolean().default(true),
  allowOverlapToleranceMs: z.number().int().min(0).max(500).default(80),
  strictTimestamps: z.boolean().default(true),
  minFps: z.number().int().default(12),
  maxFps: z.number().int().default(60),
});
export type BlueprintValidationRules = z.infer<typeof BlueprintValidationRulesSchema>;

export const VideoBlueprintSchema = z.object({
  metadata: BlueprintMetadataSchema,
  globalStyle: BlueprintGlobalStyleSchema,
  assetManifest: BlueprintAssetManifestSchema,
  characters: z.array(BlueprintCharacterDefSchema).min(1),
  scenes: z.array(BlueprintSceneDefSchema).min(1),
  animations: z.array(BlueprintAnimationEventSchema).default([]),
  audio: z.array(BlueprintAudioEventSchema).default([]),
  subtitles: z.array(BlueprintSubtitleEventSchema).default([]),
  rendering: BlueprintRenderingConfigSchema,
  validationRules: BlueprintValidationRulesSchema.default({
    requireAssetResolution: true,
    allowOverlapToleranceMs: 80,
    strictTimestamps: true,
    minFps: 12,
    maxFps: 60,
  }),
});
export type VideoBlueprint = z.infer<typeof VideoBlueprintSchema>;
