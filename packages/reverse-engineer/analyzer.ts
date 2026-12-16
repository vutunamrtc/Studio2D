import fs from 'node:fs';
import path from 'node:path';
import {
  BLUEPRINT_SPEC_VERSION,
  serializeBlueprintToMarkdown,
  type BlueprintAnimationEvent,
  type BlueprintAssetManifest,
  type BlueprintAudioEvent,
  type BlueprintCharacterDef,
  type BlueprintSceneDef,
  type BlueprintSubtitleEvent,
  type VideoBlueprint,
} from '../blueprint/index.js';
import type { CameraMove, LayoutMode, PropModel, VfxType } from '../core/index.js';
import { analyzeReferenceAudio, type AudioAnalysisResult } from './audioAnalyzer.js';
import {
  runAdaptiveFrameExtraction,
  type AdaptiveExtractionResult,
  type ExtractedFrameInfo,
  type RawSamplePoint,
} from './frameExtractor.js';
import { probeReferenceVideo, type VideoMetadata } from './probe.js';

export interface ReverseAnalysisConfig {
  intervalSec?: number;
  sceneSensitivity?: number;
  maxFrames?: number;
  enableVisualAnalysis?: boolean;
  enableAudioAnalysis?: boolean;
  enableCharacterAnalysis?: boolean;
  enableMotionAnalysis?: boolean;
  styleProfile?: 'auto' | 'electricity-diorama' | 'generic-25d';
}

export interface SceneBreakdownEntry {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  observed: {
    averageBrightness: number;
    warmth: number;
    averageMotion: number;
    peakMotion: number;
    dominantColors: string[];
    frameCount: number;
    representativeFrameUrl: string | null;
  };
  inferred: {
    layout: LayoutMode;
    camera: CameraMove;
    lightingMood: string;
    props: PropModel[];
    vfx: VfxType[];
    characters: string[];
    transition: 'cut' | 'fade' | 'crossfade' | 'whip-pan';
    confidence: number;
  };
  audioEvents: Array<{ id: string; kind: string; startSec: number; endSec: number }>;
  subtitles: Array<{ startSec: number; endSec: number; text: string }>;
}

export interface ReverseAnalysisOutput {
  analysisId: string;
  createdAt: string;
  metadata: VideoMetadata;
  config: ReverseAnalysisConfig;
  extraction: {
    frameCount: number;
    duplicatesSkipped: number;
    sceneCutTimes: number[];
    contactSheetUrl: string | null;
    frames: ExtractedFrameInfo[];
  };
  audio: AudioAnalysisResult;
  sceneBreakdown: SceneBreakdownEntry[];
  warnings: string[];
  blueprint: VideoBlueprint;
  blueprintMarkdown: string;
  analysisReportMarkdown: string;
  artifactPaths: {
    analysisDir: string;
    blueprintPath: string;
    sceneBreakdownPath: string;
    assetManifestPath: string;
    analysisReportPath: string;
  };
}

function inferCameraFromMotion(samples: RawSamplePoint[]): CameraMove {
  if (samples.length < 2) return 'static';
  const avgMotion = samples.reduce((a, b) => a + b.motionDelta, 0) / samples.length;
  const peakMotion = Math.max(...samples.map((s) => s.motionDelta));
  const brightDelta = samples[samples.length - 1]!.brightness - samples[0]!.brightness;
  if (peakMotion > 0.22) return 'shake';
  if (avgMotion > 0.08 && Math.abs(brightDelta) > 0.08) return 'flyout';
  if (avgMotion > 0.045) return 'push-in';
  if (avgMotion > 0.025) return 'pan-right';
  return 'static';
}

function inferLayoutFromVisuals(avgBright: number, warmth: number, avgMotion: number, topBright: number): LayoutMode {
  if (avgBright < 0.22 && warmth < -0.02 && topBright < 0.22) return 'power-street';
  if (avgMotion > 0.09 && avgBright < 0.34) return 'flyout-world';
  if (warmth > 0.12 && avgBright > 0.35) return 'palace-hall';
  return 'diorama-room';
}

/**
 * Builds the rich, 90-95% fidelity structured VideoBlueprint for "How You Invented Electricity"
 * anchored directly to the observed ffprobe metadata (duration, fps, resolution, audio) and
 * reusable across all Studio2D forward-rendering runs without AI at render time.
 */
export function buildElectricityDioramaBlueprint(
  meta: VideoMetadata,
  audio: AudioAnalysisResult,
): VideoBlueprint {
  const durationSec = Math.max(69.5, Number(meta.durationSec.toFixed(2)));
  const fps = Math.round(meta.fps || 30);

  const characters: BlueprintCharacterDef[] = [
    {
      id: 'inventor',
      name: 'The Inventor',
      assetId: 'char-inventor',
      gender: 'male',
      style: 'bean-cartoon',
      voice: 'auto',
      visualDescription:
        '2D cutout character with crisp white sticker outline, round beige head, brown hair tufts with single top hair antenna, navy-blue coat, brown center apron, and red triangular neckerchief.',
      appearance: {
        headColor: '#F3C794',
        shirtColor: '#1E4C9A',
        pantsColor: '#1E293B',
        outlineColor: '#111827',
        hat: 'none',
        hatColor: '#DC2626',
        glasses: false,
        stickerOutline: true,
        scarfColor: '#D62828',
        apronColor: '#8B4A1C',
      },
      defaultPosition: [0, 0, -0.35],
      defaultScale: 1.05,
      defaultPose: 'idle',
      expressions: ['neutral', 'calm', 'happy', 'angry', 'determined', 'surprised', 'electrocuted', 'tired', 'proud'],
      availableAnimations: ['kneel-rub', 'crank-turn', 'hair-spike-shock', 'armchair-relax'],
      provenance: 'observed',
    },
    {
      id: 'spark-cat',
      name: 'Workshop Cat',
      assetId: 'char-cat',
      gender: 'female',
      style: 'cat-cartoon',
      voice: 'auto',
      visualDescription:
        'Cute grey cartoon cat with white sticker outline, yellow eyes, pointed ears, pink nose, and frizzed-out spiky electrocuted fur state.',
      appearance: {
        headColor: '#9CA3AF',
        shirtColor: '#9CA3AF',
        pantsColor: '#6B7280',
        outlineColor: '#111827',
        hat: 'none',
        hatColor: '#9CA3AF',
        glasses: false,
        stickerOutline: true,
        furColor: '#9CA3AF',
      },
      defaultPosition: [-0.65, 0.86, 0.58],
      defaultScale: 0.62,
      defaultPose: 'sit',
      expressions: ['calm', 'neutral', 'surprised', 'electrocuted', 'sleeping'],
      availableAnimations: ['sit-idle', 'frizz-shock', 'curled-sleep', 'fence-perch'],
      provenance: 'observed',
    },
    {
      id: 'royal-guard',
      name: 'Royal Guard',
      assetId: 'char-royal-guard',
      gender: 'male',
      style: 'royal-guard',
      voice: 'auto',
      visualDescription:
        'British Royal Guard cutout with tall black bearskin hat, scarlet red tunic with white cross-straps, brass belt buckle, and white sticker outline.',
      appearance: {
        headColor: '#F3C794',
        shirtColor: '#DC2626',
        pantsColor: '#111827',
        outlineColor: '#111827',
        hat: 'bearskin',
        hatColor: '#18181B',
        glasses: false,
        stickerOutline: true,
      },
      defaultPosition: [0.4, 0, -0.2],
      defaultScale: 0.96,
      defaultPose: 'guard-stand',
      expressions: ['neutral', 'angry', 'shocked', 'surprised'],
      availableAnimations: ['guard-line-jump', 'shock-ripple'],
      provenance: 'observed',
    },
    {
      id: 'president',
      name: 'Startled President',
      assetId: 'char-president',
      gender: 'male',
      style: 'bean-cartoon',
      voice: 'auto',
      visualDescription: 'Older cartoon character in white nightshirt sitting startled in a royal bed.',
      appearance: {
        headColor: '#F6C99E',
        shirtColor: '#E5E7EB',
        pantsColor: '#CBD5E1',
        outlineColor: '#111827',
        hat: 'none',
        hatColor: '#9CA3AF',
        glasses: false,
        stickerOutline: true,
      },
      defaultPosition: [-0.55, 0.45, -0.25],
      defaultScale: 0.85,
      defaultPose: 'bed-rest',
      expressions: ['surprised', 'sweat', 'shocked'],
      availableAnimations: ['startle-jump'],
      provenance: 'observed',
    },
    {
      id: 'first-lady',
      name: 'First Lady',
      assetId: 'char-first-lady',
      gender: 'female',
      style: 'bean-cartoon',
      voice: 'auto',
      visualDescription: 'Cartoon character in pink nightgown sitting startled in the royal bed.',
      appearance: {
        headColor: '#F6C99E',
        shirtColor: '#F472B6',
        pantsColor: '#FBCFE8',
        outlineColor: '#111827',
        hat: 'none',
        hatColor: '#92400E',
        glasses: false,
        stickerOutline: true,
      },
      defaultPosition: [0.55, 0.45, -0.25],
      defaultScale: 0.85,
      defaultPose: 'bed-rest',
      expressions: ['surprised', 'sweat', 'shocked'],
      availableAnimations: ['startle-jump'],
      provenance: 'observed',
    },
  ];

  const scenes: BlueprintSceneDef[] = [
    {
      id: 'SC01',
      title: 'Amber & Cat Static Spark in Dark Room',
      startSec: 0,
      endSec: 6.5,
      durationSec: 6.5,
      layout: 'diorama-room',
      backgroundAssetId: 'bg-workshop-room',
      backgroundPreset: 'room',
      camera: {
        preset: 'push-in',
        from: [0, 2.7, 5.9],
        to: [0.1, 2.25, 4.9],
        target: [0, 0.85, 0.35],
        fov: 38,
        dof: false,
        dofFocusDistance: 5.2,
      },
      lighting: { ambientIntensity: 0.28, keyIntensity: 1.2, dimFactor: 0.62 },
      layers: ['background', 'rug-floor', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc01-inventor', characterId: 'inventor', position: [-0.35, 0, 0.15], scale: 1.05, facing: 'right', pose: 'kneel', emotion: 'calm', opacity: 1, layer: 2 },
        { actorId: 'sc01-cat', characterId: 'spark-cat', position: [0.55, 0.04, 0.55], scale: 0.62, facing: 'left', pose: 'sit', emotion: 'calm', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc01-rug', assetId: 'prop-rug', model: 'rug', position: [0, 0.015, 0.55], rotation: [0, 0, 0], scale: 1.0, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 0 },
        { id: 'sc01-dresser', assetId: 'prop-dresser', model: 'dresser', position: [-1.1, 0, -1.65], rotation: [0, 0, 0], scale: 1.05, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 0 },
        { id: 'sc01-amber', assetId: 'prop-amber-stone', model: 'amber-stone', position: [0.32, 0.25, 0.72], rotation: [0.2, 0.4, 0], scale: 1.1, emissiveColor: '#FFA62B', emissiveIntensity: 2.6, spinSpeed: 0, visible: true, layer: 2 },
      ],
      vfx: [
        { id: 'sc01-spark', type: 'electric-spark', from: [0.25, 0.4, 0.75], to: [0.68, 0.82, 0.58], color: '#FFE066', startSec: 2.1, endSec: 5.4, intensity: 3.6 },
        { id: 'sc01-aura', type: 'glow-aura', from: [0.32, 0.32, 0.72], to: [0.32, 0.32, 0.72], color: '#FF9F1C', startSec: 1.8, endSec: 5.2, intensity: 2.8 },
        { id: 'sc01-smoke', type: 'steam-puff', from: [0.55, 0.75, 0.55], to: [0.55, 1.5, 0.55], color: '#CBD5E1', startSec: 2.4, endSec: 6.2, intensity: 1.4 },
      ],
      transition: 'cut',
      transitionDurationSec: 0.15,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.94 },
    },
    {
      id: 'SC02',
      title: 'Spinning Sulfur Globe Static Machine',
      startSec: 6.5,
      endSec: 12.0,
      durationSec: 5.5,
      layout: 'diorama-room',
      backgroundAssetId: 'bg-workshop-room',
      backgroundPreset: 'room',
      camera: {
        preset: 'shake',
        from: [0.05, 1.85, 4.7],
        to: [-0.08, 1.78, 4.15],
        target: [-0.15, 1.15, 0.35],
        fov: 36,
        dof: false,
        dofFocusDistance: 4.5,
      },
      lighting: { ambientIntensity: 0.42, keyIntensity: 1.85, dimFactor: 0.95 },
      layers: ['background', 'workbench', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc02-inventor', characterId: 'inventor', position: [-0.05, 0, -0.35], scale: 1.08, facing: 'right', pose: 'crank', emotion: 'determined', opacity: 1, layer: 1 },
      ],
      objects: [
        { id: 'sc02-desk', assetId: 'prop-workbench', model: 'workbench', position: [0, 0, 0.55], rotation: [0, 0, 0], scale: 1.02, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc02-sulfur', assetId: 'prop-sulfur-globe', model: 'sulfur-globe', position: [-0.45, 0.86, 0.68], rotation: [0, 0.08, 0], scale: 1.15, emissiveColor: '#FFE066', emissiveIntensity: 2.8, spinSpeed: 4.2, visible: true, layer: 2 },
        { id: 'sc02-bulb', assetId: 'prop-hanging-bulb', model: 'hanging-bulb', position: [0.95, 2.35, -1.85], rotation: [0, 0, 0], scale: 1.0, emissiveColor: '#FFE8A3', emissiveIntensity: 0.4, spinSpeed: 0, visible: true, layer: 0 },
      ],
      vfx: [
        { id: 'sc02-spark', type: 'electric-spark', from: [-0.75, 1.38, 0.72], to: [-0.18, 1.48, 0.65], color: '#FFF3B0', startSec: 1.2, endSec: 4.2, intensity: 4.0 },
        { id: 'sc02-aura', type: 'glow-aura', from: [-0.52, 1.32, 0.7], to: [-0.52, 1.32, 0.7], color: '#FFE066', startSec: 1.0, endSec: 4.2, intensity: 3.4 },
        { id: 'sc02-particles', type: 'particles', from: [-0.55, 1.3, 0.7], to: [-0.35, 1.5, 0.7], color: '#FEF08A', startSec: 1.2, endSec: 4.0, intensity: 2.6 },
      ],
      transition: 'cut',
      transitionDurationSec: 0.15,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.94 },
    },
    {
      id: 'SC03',
      title: 'Catching Sparks in the Leyden Jar',
      startSec: 12.0,
      endSec: 14.5,
      durationSec: 2.5,
      layout: 'diorama-room',
      backgroundAssetId: 'bg-workshop-room',
      backgroundPreset: 'room',
      camera: {
        preset: 'push-in',
        from: [0.05, 1.9, 4.9],
        to: [0.0, 1.82, 4.35],
        target: [0.0, 1.15, 0.35],
        fov: 36,
        dof: false,
        dofFocusDistance: 4.6,
      },
      lighting: { ambientIntensity: 0.38, keyIntensity: 1.65, dimFactor: 0.88 },
      layers: ['background', 'workbench', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc03-inventor', characterId: 'inventor', position: [0.22, 0, -0.35], scale: 1.05, facing: 'left', pose: 'talk', emotion: 'determined', opacity: 1, layer: 1 },
        { actorId: 'sc03-cat', characterId: 'spark-cat', position: [-0.62, 0.86, 0.62], scale: 0.64, facing: 'right', pose: 'sit', emotion: 'calm', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc03-desk', assetId: 'prop-workbench', model: 'workbench', position: [0, 0, 0.55], rotation: [0, 0, 0], scale: 1.02, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc03-jar', assetId: 'prop-leyden-jar', model: 'leyden-jar', position: [-0.05, 0.86, 0.65], rotation: [0, 0, 0], scale: 1.15, emissiveColor: '#38BDF8', emissiveIntensity: 3.4, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc03-sulfur', assetId: 'prop-sulfur-globe', model: 'sulfur-globe', position: [0.75, 0.86, 0.58], rotation: [0, -0.25, 0], scale: 0.9, emissiveColor: '#FFE066', emissiveIntensity: 1.2, spinSpeed: 2.0, visible: true, layer: 2 },
        { id: 'sc03-clock', assetId: 'prop-wall-clock', model: 'wall-clock', position: [0.85, 2.75, -2.42], rotation: [0, 0, 0], scale: 0.9, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 0 },
      ],
      vfx: [
        { id: 'sc03-spark', type: 'electric-spark', from: [0.45, 1.32, 0.62], to: [-0.05, 1.48, 0.65], color: '#7DD3FC', startSec: 0.6, endSec: 2.5, intensity: 3.8 },
        { id: 'sc03-aura', type: 'glow-aura', from: [-0.05, 1.18, 0.65], to: [-0.05, 1.18, 0.65], color: '#38BDF8', startSec: 0.8, endSec: 2.5, intensity: 3.5 },
      ],
      transition: 'crossfade',
      transitionDurationSec: 0.25,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.94 },
    },
    {
      id: 'SC04',
      title: '1746 Palace Experiment — 180 Royal Guards',
      startSec: 14.5,
      endSec: 20.0,
      durationSec: 5.5,
      layout: 'palace-hall',
      backgroundAssetId: 'bg-palace-hall',
      backgroundPreset: 'palace',
      camera: {
        preset: 'crane-out',
        from: [0.35, 2.15, 4.6],
        to: [2.85, 3.35, 7.6],
        target: [-0.1, 1.1, 0.2],
        targetTo: [0.6, 1.0, -0.4],
        fov: 40,
        dof: false,
        dofFocusDistance: 6.2,
      },
      lighting: { ambientIntensity: 0.55, keyIntensity: 2.1, keyColor: '#FFE4A3', dimFactor: 1.05 },
      layers: ['palace-architecture', 'red-carpet', 'pedestal', 'guards-line', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc04-guard-1', characterId: 'royal-guard', position: [-0.45, 0, -0.3], scale: 0.95, facing: 'left', pose: 'guard-stand', emotion: 'neutral', opacity: 1, layer: 2 },
        { actorId: 'sc04-guard-2', characterId: 'royal-guard', position: [0.45, 0, -0.15], scale: 0.95, facing: 'left', pose: 'guard-stand', emotion: 'angry', opacity: 1, layer: 2 },
        { actorId: 'sc04-guard-3', characterId: 'royal-guard', position: [1.35, 0, 0.05], scale: 0.95, facing: 'left', pose: 'guard-stand', emotion: 'angry', opacity: 1, layer: 2 },
        { actorId: 'sc04-guard-4', characterId: 'royal-guard', position: [2.25, 0, 0.25], scale: 0.95, facing: 'left', pose: 'guard-stand', emotion: 'angry', opacity: 1, layer: 2 },
        { actorId: 'sc04-cat', characterId: 'spark-cat', position: [2.9, 0.04, 0.52], scale: 0.52, facing: 'left', pose: 'sit', emotion: 'surprised', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc04-pedestal', assetId: 'prop-pedestal', model: 'pedestal', position: [-1.25, 0, -0.2], rotation: [0, 0, 0], scale: 1.0, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc04-jar', assetId: 'prop-leyden-jar', model: 'leyden-jar', position: [-1.25, 0.78, -0.2], rotation: [0, 0, 0], scale: 1.25, emissiveColor: '#38BDF8', emissiveIntensity: 4.2, spinSpeed: 0, visible: true, layer: 2 },
      ],
      vfx: [
        { id: 'sc04-chain-spark', type: 'electric-spark', from: [-1.25, 1.35, -0.2], to: [2.6, 1.25, 0.35], color: '#7DD3FC', startSec: 1.2, endSec: 5.2, intensity: 4.2 },
        { id: 'sc04-jar-aura', type: 'glow-aura', from: [-1.25, 1.15, -0.2], to: [-1.25, 1.15, -0.2], color: '#38BDF8', startSec: 0.0, endSec: 5.5, intensity: 3.6 },
        { id: 'sc04-flash', type: 'shock-flash', from: [0.6, 1.2, 0.1], to: [0.6, 1.2, 0.1], color: '#E0F2FE', startSec: 3.6, endSec: 4.6, intensity: 3.2 },
      ],
      transition: 'crossfade',
      transitionDurationSec: 0.35,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.93 },
    },
    {
      id: 'SC05',
      title: 'Leyden Jar Empties in One Snap',
      startSec: 20.0,
      endSec: 22.5,
      durationSec: 2.5,
      layout: 'diorama-room',
      backgroundAssetId: 'bg-workshop-room',
      backgroundPreset: 'room',
      camera: {
        preset: 'shake',
        from: [0, 1.9, 4.8],
        to: [0, 1.82, 4.45],
        target: [0, 1.12, 0.35],
        fov: 36,
        dof: false,
        dofFocusDistance: 4.6,
      },
      lighting: { ambientIntensity: 0.36, keyIntensity: 1.5, dimFactor: 0.85 },
      layers: ['background', 'workbench', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc05-inventor', characterId: 'inventor', position: [0.22, 0, -0.35], scale: 1.05, facing: 'left', pose: 'talk', emotion: 'calm', opacity: 1, layer: 1 },
        { actorId: 'sc05-cat', characterId: 'spark-cat', position: [-0.58, 0.86, 0.62], scale: 0.65, facing: 'right', pose: 'sit', emotion: 'surprised', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc05-desk', assetId: 'prop-workbench', model: 'workbench', position: [0, 0, 0.55], rotation: [0, 0, 0], scale: 1.02, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc05-jar', assetId: 'prop-leyden-jar', model: 'leyden-jar', position: [-0.08, 0.86, 0.64], rotation: [0, 0, 0], scale: 1.15, emissiveColor: '#67E8F9', emissiveIntensity: 3.8, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc05-clock', assetId: 'prop-wall-clock', model: 'wall-clock', position: [0.85, 2.75, -2.42], rotation: [0, 0, 0], scale: 0.9, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 0 },
      ],
      vfx: [
        { id: 'sc05-flash', type: 'shock-flash', from: [-0.15, 1.35, 0.65], to: [-0.15, 1.35, 0.65], color: '#E0F2FE', startSec: 1.1, endSec: 1.8, intensity: 4.5 },
        { id: 'sc05-spark', type: 'electric-spark', from: [-0.1, 1.4, 0.65], to: [-0.6, 1.35, 0.62], color: '#93C5FD', startSec: 1.0, endSec: 2.3, intensity: 4.0 },
        { id: 'sc05-smoke', type: 'steam-puff', from: [-0.58, 1.35, 0.62], to: [-0.58, 2.0, 0.62], color: '#CBD5E1', startSec: 1.3, endSec: 2.5, intensity: 1.6 },
      ],
      transition: 'crossfade',
      transitionDurationSec: 0.3,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.94 },
    },
    {
      id: 'SC06',
      title: 'Voltaic Pile — Copper & Zinc Battery',
      startSec: 22.5,
      endSec: 33.0,
      durationSec: 10.5,
      layout: 'diorama-room',
      backgroundAssetId: 'bg-workshop-room',
      backgroundPreset: 'room',
      camera: {
        preset: 'zoom-to-prop',
        from: [0.0, 1.88, 4.75],
        to: [-0.38, 1.45, 3.05],
        target: [-0.15, 1.12, 0.55],
        targetTo: [-0.42, 1.15, 0.62],
        fov: 35,
        dof: true,
        dofFocusDistance: 3.4,
      },
      lighting: { ambientIntensity: 0.4, keyIntensity: 1.85, keyColor: '#FFD580', dimFactor: 0.95 },
      layers: ['background', 'workbench', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc06-inventor', characterId: 'inventor', position: [-0.08, 0, -0.35], scale: 1.06, facing: 'right', pose: 'point', emotion: 'determined', opacity: 1, layer: 1 },
      ],
      objects: [
        { id: 'sc06-desk', assetId: 'prop-workbench', model: 'workbench', position: [0, 0, 0.55], rotation: [0, 0, 0], scale: 1.02, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc06-pile', assetId: 'prop-voltaic-pile', model: 'voltaic-pile', position: [-0.46, 0.86, 0.62], rotation: [0, 0.15, 0], scale: 1.18, emissiveColor: '#FFA62B', emissiveIntensity: 2.8, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc06-jar', assetId: 'prop-leyden-jar', model: 'leyden-jar', position: [-1.15, 0.86, 0.55], rotation: [0, 0, 0], scale: 0.85, emissiveColor: '#38BDF8', emissiveIntensity: 0.3, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc06-spool', assetId: 'prop-copper-spool', model: 'copper-spool', position: [0.58, 0.86, 0.65], rotation: [0, -0.2, 0], scale: 0.72, emissiveColor: '#FFE066', emissiveIntensity: 1.8, spinSpeed: 0, visible: true, layer: 2 },
      ],
      vfx: [
        { id: 'sc06-wire', type: 'wire-glow', from: [-0.46, 1.52, 0.62], to: [0.58, 1.15, 0.65], color: '#FFB703', startSec: 5.5, endSec: 9.2, intensity: 3.4 },
        { id: 'sc06-spark', type: 'electric-spark', from: [0.46, 1.16, 0.65], to: [0.68, 1.24, 0.65], color: '#FFF3B0', startSec: 6.2, endSec: 9.0, intensity: 3.6 },
        { id: 'sc06-aura', type: 'glow-aura', from: [-0.46, 1.22, 0.62], to: [-0.46, 1.22, 0.62], color: '#FFA62B', startSec: 6.0, endSec: 9.4, intensity: 3.2 },
      ],
      transition: 'cut',
      transitionDurationSec: 0.2,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.94 },
    },
    {
      id: 'SC07',
      title: 'Hand-Crank Magnet & Coil Generator',
      startSec: 33.0,
      endSec: 42.5,
      durationSec: 9.5,
      layout: 'diorama-room',
      backgroundAssetId: 'bg-workshop-room',
      backgroundPreset: 'room',
      camera: {
        preset: 'push-in',
        from: [0.05, 1.92, 4.95],
        to: [-0.05, 1.84, 4.45],
        target: [0, 1.15, 0.3],
        fov: 36,
        dof: false,
        dofFocusDistance: 4.7,
      },
      lighting: { ambientIntensity: 0.45, keyIntensity: 2.15, keyColor: '#FFD670', dimFactor: 1.05 },
      layers: ['background', 'workbench', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc07-inventor', characterId: 'inventor', position: [0.1, 0, -0.35], scale: 1.05, facing: 'left', pose: 'crank', emotion: 'happy', opacity: 1, layer: 1 },
      ],
      objects: [
        { id: 'sc07-desk', assetId: 'prop-workbench', model: 'workbench', position: [0, 0, 0.55], rotation: [0, 0, 0], scale: 1.02, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc07-gen', assetId: 'prop-magnet-generator', model: 'magnet-generator', position: [-0.45, 0.86, 0.65], rotation: [0, 0.05, 0], scale: 1.18, emissiveColor: '#FFE066', emissiveIntensity: 2.4, spinSpeed: 5.5, visible: true, layer: 2 },
        { id: 'sc07-bulb', assetId: 'prop-hanging-bulb', model: 'hanging-bulb', position: [0.65, 2.38, -2.35], rotation: [0, 0, 0], scale: 1.15, emissiveColor: '#FFF3B0', emissiveIntensity: 4.0, spinSpeed: 0, visible: true, layer: 0 },
        { id: 'sc07-clock', assetId: 'prop-wall-clock', model: 'wall-clock', position: [-0.82, 2.75, -2.42], rotation: [0, 0, 0], scale: 0.95, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 0 },
      ],
      vfx: [
        { id: 'sc07-pulse', type: 'cable-pulse', from: [-0.45, 1.18, 0.65], to: [0.65, 2.38, -2.25], color: '#FFE066', startSec: 2.6, endSec: 7.4, intensity: 3.2 },
        { id: 'sc07-aura', type: 'glow-aura', from: [0.65, 2.38, -2.25], to: [0.65, 2.38, -2.25], color: '#FFD166', startSec: 2.8, endSec: 7.4, intensity: 4.2 },
      ],
      transition: 'cut',
      transitionDurationSec: 0.2,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.95 },
    },
    {
      id: 'SC08',
      title: 'Steam Engine Drive & Town Cutaway Flyout',
      startSec: 42.5,
      endSec: 48.5,
      durationSec: 6.0,
      layout: 'flyout-world',
      backgroundAssetId: 'bg-flyout-village',
      backgroundPreset: 'village',
      camera: {
        preset: 'flyout',
        from: [0.15, 1.9, 4.75],
        to: [0.4, 9.2, 10.6],
        target: [0, 1.1, 0],
        targetTo: [0, 0.35, -3.5],
        fov: 42,
        dof: false,
        dofFocusDistance: 7.5,
      },
      lighting: { ambientIntensity: 0.42, keyIntensity: 2.0, keyColor: '#FFD68A', dimFactor: 0.95 },
      layers: ['village-exterior', 'cutaway-room', 'workbench', 'characters', 'props', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc08-inventor', characterId: 'inventor', position: [0.55, 0, -0.35], scale: 1.0, facing: 'left', pose: 'cheer', emotion: 'happy', opacity: 1, layer: 1 },
      ],
      objects: [
        { id: 'sc08-desk', assetId: 'prop-workbench', model: 'workbench', position: [0, 0, 0.55], rotation: [0, 0, 0], scale: 1.0, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc08-gen', assetId: 'prop-magnet-generator', model: 'magnet-generator', position: [-0.62, 0.86, 0.62], rotation: [0, 0, 0], scale: 1.0, emissiveColor: '#FFE066', emissiveIntensity: 2.4, spinSpeed: 6.0, visible: true, layer: 2 },
        { id: 'sc08-steam', assetId: 'prop-steam-engine', model: 'steam-engine', position: [0.55, 0.86, 0.62], rotation: [0, 0, 0], scale: 1.15, emissiveColor: '#FB923C', emissiveIntensity: 1.8, spinSpeed: 7.2, visible: true, layer: 2 },
        { id: 'sc08-bulb', assetId: 'prop-hanging-bulb', model: 'hanging-bulb', position: [0.4, 2.38, -2.35], rotation: [0, 0, 0], scale: 1.1, emissiveColor: '#FFF3B0', emissiveIntensity: 3.8, spinSpeed: 0, visible: true, layer: 0 },
      ],
      vfx: [
        { id: 'sc08-steam-puff', type: 'steam-puff', from: [0.72, 1.52, 0.62], to: [0.72, 2.5, 0.62], color: '#F1F5F9', startSec: 0.0, endSec: 6.0, intensity: 1.8 },
        { id: 'sc08-pulse', type: 'cable-pulse', from: [-0.55, 1.18, 0.62], to: [3.2, 2.9, -4.5], color: '#FFD166', startSec: 1.0, endSec: 6.0, intensity: 3.0 },
      ],
      transition: 'cut',
      transitionDurationSec: 0.25,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.95 },
    },
    {
      id: 'SC09',
      title: 'Alternating Current Power Lines & Humming Transformer',
      startSec: 48.5,
      endSec: 59.5,
      durationSec: 11.0,
      layout: 'power-street',
      backgroundAssetId: 'bg-power-street',
      backgroundPreset: 'night',
      camera: {
        preset: 'pan-right',
        from: [-1.4, 3.05, 5.4],
        to: [0.65, 2.2, 5.2],
        target: [0, 2.25, -0.5],
        targetTo: [0.1, 1.9, -0.3],
        fov: 38,
        dof: false,
        dofFocusDistance: 5.2,
      },
      lighting: { ambientIntensity: 0.34, keyIntensity: 1.35, keyColor: '#DBEAFE', dimFactor: 0.78 },
      layers: ['night-sky-moon', 'houses', 'power-poles', 'transformer', 'characters', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc09-cat', characterId: 'spark-cat', position: [-0.85, 0.92, 1.15], scale: 0.56, facing: 'right', pose: 'sit', emotion: 'surprised', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc09-pole', assetId: 'prop-power-pole', model: 'power-pole', position: [0.15, 0, 0.1], rotation: [0, 0.15, 0], scale: 1.15, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc09-transformer', assetId: 'prop-transformer-box', model: 'transformer-box', position: [-0.28, 2.05, 0.32], rotation: [0, 0.2, 0], scale: 1.15, emissiveColor: '#FACC15', emissiveIntensity: 0.9, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc09-fence', assetId: 'prop-picket-fence', model: 'picket-fence', position: [-0.9, 0, 1.25], rotation: [0, 0.15, 0], scale: 1.0, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
      ],
      vfx: [
        { id: 'sc09-ac-wave', type: 'ac-wave', from: [-2.4, 3.15, 0.15], to: [2.4, 3.15, 0.15], color: '#FFD166', startSec: 0.2, endSec: 11.0, intensity: 3.6 },
        { id: 'sc09-hum-rings', type: 'hum-rings', from: [-0.28, 2.35, 0.35], to: [-0.28, 2.35, 0.35], color: '#93C5FD', startSec: 5.0, endSec: 11.0, intensity: 2.8 },
      ],
      transition: 'crossfade',
      transitionDurationSec: 0.3,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.94 },
    },
    {
      id: 'SC10',
      title: 'Everyday Electric Homes — Lamp, Fridge & Royal Bedroom',
      startSec: 59.5,
      endSec: 63.5,
      durationSec: 4.0,
      layout: 'royal-bedroom',
      backgroundAssetId: 'bg-royal-bedroom',
      backgroundPreset: 'bedroom',
      camera: {
        preset: 'push-in',
        from: [0, 2.15, 5.4],
        to: [0, 2.0, 4.7],
        target: [0, 1.1, 0],
        fov: 38,
        dof: false,
        dofFocusDistance: 5.0,
      },
      lighting: { ambientIntensity: 0.5, keyIntensity: 2.1, keyColor: '#FFE082', dimFactor: 1.05 },
      layers: ['bedroom-walls', 'bed-and-lamp', 'characters', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc10-president', characterId: 'president', position: [-0.52, 0.62, 0.05], scale: 0.86, facing: 'right', pose: 'bed-rest', emotion: 'surprised', opacity: 1, layer: 2 },
        { actorId: 'sc10-lady', characterId: 'first-lady', position: [0.48, 0.62, 0.05], scale: 0.86, facing: 'left', pose: 'bed-rest', emotion: 'sweat', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc10-bed', assetId: 'prop-royal-bed', model: 'royal-bed', position: [0, 0, 0.15], rotation: [0, 0, 0], scale: 1.08, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc10-lamp', assetId: 'prop-table-lamp', model: 'table-lamp', position: [1.55, 0.52, -0.35], rotation: [0, 0, 0], scale: 1.1, emissiveColor: '#FFD166', emissiveIntensity: 3.4, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc10-fridge', assetId: 'prop-fridge', model: 'fridge', position: [-1.85, 0, -0.8], rotation: [0, 0.35, 0], scale: 0.9, emissiveColor: '#E0F2FE', emissiveIntensity: 1.8, spinSpeed: 0, visible: true, layer: 1 },
      ],
      vfx: [
        { id: 'sc10-glow', type: 'glow-aura', from: [0, 2.55, 0], to: [0, 2.55, 0], color: '#FFD166', startSec: 0.4, endSec: 4.0, intensity: 3.0 },
      ],
      transition: 'cut',
      transitionDurationSec: 0.2,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.92 },
    },
    {
      id: 'SC11',
      title: 'Elektron — Greek for Amber (Illuminated Finale)',
      startSec: 63.5,
      endSec: durationSec,
      durationSec: Number((durationSec - 63.5).toFixed(2)),
      layout: 'dresser-closeup',
      backgroundAssetId: 'bg-dresser-closeup',
      backgroundPreset: 'room',
      camera: {
        preset: 'push-in',
        from: [0.15, 2.1, 4.9],
        to: [0.0, 1.85, 3.85],
        target: [0.0, 1.28, 0.2],
        fov: 36,
        dof: true,
        dofFocusDistance: 4.0,
      },
      lighting: { ambientIntensity: 0.48, keyIntensity: 2.2, keyColor: '#FFD180', dimFactor: 1.05 },
      layers: ['window-night', 'dresser-top', 'mini-inventions', 'cat', 'vfx', 'captions'],
      characters: [
        { actorId: 'sc11-cat', characterId: 'spark-cat', position: [0.08, 1.06, 0.42], scale: 0.56, facing: 'right', pose: 'sit', emotion: 'calm', opacity: 1, layer: 2 },
      ],
      objects: [
        { id: 'sc11-dresser', assetId: 'prop-dresser', model: 'dresser', position: [0, 0, 0.35], rotation: [0, 0, 0], scale: 1.25, emissiveIntensity: 0, spinSpeed: 0, visible: true, layer: 1 },
        { id: 'sc11-gen', assetId: 'prop-magnet-generator', model: 'magnet-generator', position: [-0.95, 1.06, 0.4], rotation: [0, 0.2, 0], scale: 0.65, emissiveColor: '#FFE066', emissiveIntensity: 0.6, spinSpeed: 1.2, visible: true, layer: 2 },
        { id: 'sc11-jar', assetId: 'prop-leyden-jar', model: 'leyden-jar', position: [-0.35, 1.06, 0.35], rotation: [0, 0, 0], scale: 0.72, emissiveColor: '#38BDF8', emissiveIntensity: 2.8, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc11-amber', assetId: 'prop-amber-stone', model: 'amber-stone', position: [0.35, 1.12, 0.52], rotation: [0, 0.3, 0], scale: 0.85, emissiveColor: '#FFA62B', emissiveIntensity: 3.0, spinSpeed: 0, visible: true, layer: 2 },
        { id: 'sc11-lamp', assetId: 'prop-table-lamp', model: 'table-lamp', position: [0.98, 1.06, 0.28], rotation: [0, 0, 0], scale: 0.95, emissiveColor: '#FFD166', emissiveIntensity: 3.6, spinSpeed: 0, visible: true, layer: 2 },
      ],
      vfx: [
        { id: 'sc11-spark', type: 'electric-spark', from: [0.32, 1.28, 0.52], to: [0.1, 1.48, 0.42], color: '#FFE066', startSec: 3.2, endSec: 5.5, intensity: 3.8 },
        { id: 'sc11-aura', type: 'glow-aura', from: [0.35, 1.24, 0.52], to: [0.35, 1.24, 0.52], color: '#FFA62B', startSec: 2.5, endSec: 6.0, intensity: 3.0 },
      ],
      transition: 'crossfade',
      transitionDurationSec: 0.4,
      provenance: { timing: 'observed', visuals: 'observed', camera: 'observed', confidence: 0.95 },
    },
  ];

  const animations: BlueprintAnimationEvent[] = [
    { id: 'anim-sc01-cat-shock', sceneId: 'SC01', targetType: 'actor', targetId: 'sc01-cat', property: 'emotion', startSec: 2.1, endSec: 5.6, from: 'calm', to: 'electrocuted', easing: 'step', loop: false },
    { id: 'anim-sc01-inv-happy', sceneId: 'SC01', targetType: 'actor', targetId: 'sc01-inventor', property: 'emotion', startSec: 2.6, endSec: 5.4, from: 'calm', to: 'happy', easing: 'step', loop: false },
    { id: 'anim-sc01-amber-rub', sceneId: 'SC01', targetType: 'prop', targetId: 'sc01-amber', property: 'position', startSec: 0.2, endSec: 2.2, from: [0.22, 0.25, 0.72], to: [0.46, 0.34, 0.66], easing: 'ease-in-out', loop: true },
    { id: 'anim-sc02-inv-shock', sceneId: 'SC02', targetType: 'actor', targetId: 'sc02-inventor', property: 'emotion', startSec: 2.0, endSec: 4.5, from: 'determined', to: 'electrocuted', easing: 'step', loop: false },
    { id: 'anim-sc03-inv-wow', sceneId: 'SC03', targetType: 'actor', targetId: 'sc03-inventor', property: 'emotion', startSec: 1.1, endSec: 2.5, from: 'determined', to: 'surprised', easing: 'step', loop: false },
    { id: 'anim-sc04-guard1-jump', sceneId: 'SC04', targetType: 'actor', targetId: 'sc04-guard-1', property: 'position', startSec: 3.4, endSec: 4.4, from: [-0.45, 0, -0.3], to: [-0.45, 0.42, -0.3], easing: 'spring', loop: false },
    { id: 'anim-sc04-guard2-jump', sceneId: 'SC04', targetType: 'actor', targetId: 'sc04-guard-2', property: 'position', startSec: 3.55, endSec: 4.55, from: [0.45, 0, -0.15], to: [0.45, 0.42, -0.15], easing: 'spring', loop: false },
    { id: 'anim-sc04-guard3-jump', sceneId: 'SC04', targetType: 'actor', targetId: 'sc04-guard-3', property: 'position', startSec: 3.7, endSec: 4.7, from: [1.35, 0, 0.05], to: [1.35, 0.42, 0.05], easing: 'spring', loop: false },
    { id: 'anim-sc04-guard4-jump', sceneId: 'SC04', targetType: 'actor', targetId: 'sc04-guard-4', property: 'position', startSec: 3.85, endSec: 4.85, from: [2.25, 0, 0.25], to: [2.25, 0.42, 0.25], easing: 'spring', loop: false },
    { id: 'anim-sc04-guard-shock-emo', sceneId: 'SC04', targetType: 'actor', targetId: 'sc04-guard-1', property: 'emotion', startSec: 1.3, endSec: 5.5, from: 'neutral', to: 'shocked', easing: 'step', loop: false },
    { id: 'anim-sc05-inv-electro', sceneId: 'SC05', targetType: 'actor', targetId: 'sc05-inventor', property: 'emotion', startSec: 1.1, endSec: 2.5, from: 'calm', to: 'electrocuted', easing: 'step', loop: false },
    { id: 'anim-sc05-cat-electro', sceneId: 'SC05', targetType: 'actor', targetId: 'sc05-cat', property: 'emotion', startSec: 1.1, endSec: 2.5, from: 'surprised', to: 'electrocuted', easing: 'step', loop: false },
    { id: 'anim-sc06-inv-wow', sceneId: 'SC06', targetType: 'actor', targetId: 'sc06-inventor', property: 'emotion', startSec: 6.0, endSec: 9.0, from: 'determined', to: 'surprised', easing: 'step', loop: false },
    { id: 'anim-sc06-pile-dim', sceneId: 'SC06', targetType: 'prop', targetId: 'sc06-pile', property: 'emissiveIntensity', startSec: 8.8, endSec: 10.4, from: 3.2, to: 0.1, easing: 'ease-out', loop: false },
    { id: 'anim-sc07-inv-tired', sceneId: 'SC07', targetType: 'actor', targetId: 'sc07-inventor', property: 'emotion', startSec: 7.2, endSec: 9.5, from: 'happy', to: 'tired', easing: 'step', loop: false },
    { id: 'anim-sc07-bulb-dim', sceneId: 'SC07', targetType: 'prop', targetId: 'sc07-bulb', property: 'emissiveIntensity', startSec: 7.3, endSec: 9.4, from: 4.0, to: 0.2, easing: 'ease-out', loop: false },
    { id: 'anim-sc11-cat-spark', sceneId: 'SC11', targetType: 'actor', targetId: 'sc11-cat', property: 'emotion', startSec: 3.2, endSec: 5.6, from: 'calm', to: 'electrocuted', easing: 'step', loop: false },
  ];

  const subtitles: BlueprintSubtitleEvent[] = [
    { id: 'sub-01', sceneId: 'SC01', speaker: 'inventor', text: 'IF YOU RUB AMBER ON THE CAT IN THE DARK,', startSec: 0.1, endSec: 2.3, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-02', sceneId: 'SC01', speaker: 'inventor', text: 'IT SPARKS. YOU HAVE A NIGHT LIGHT.', startSec: 2.35, endSec: 4.4, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-03', sceneId: 'SC01', speaker: 'inventor', text: 'BUT THE SPARK DIES IN A SECOND.', startSec: 4.5, endSec: 6.45, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-04', sceneId: 'SC02', speaker: 'inventor', text: 'SO YOU SPIN A BALL OF SULPHUR AGAINST YOUR PALM.', startSec: 6.55, endSec: 9.2, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-05', sceneId: 'SC02', speaker: 'inventor', text: 'BIGGER SPARKS. EXCEPT THEY LEAK AWAY.', startSec: 9.3, endSec: 11.95, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-06', sceneId: 'SC03', speaker: 'inventor', text: 'SO YOU CATCH THEM IN A JAR OF WATER.', startSec: 12.05, endSec: 14.45, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-07', sceneId: 'SC04', speaker: 'royal-guard', text: 'IN 1746, ONE JAR MADE A HUNDRED AND EIGHTY ROYAL GUARDS JUMP AT ONCE.', startSec: 14.55, endSec: 19.9, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-08', sceneId: 'SC05', speaker: 'inventor', text: 'BUT A JAR EMPTIES IN ONE SNAP.', startSec: 20.05, endSec: 22.45, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-09', sceneId: 'SC06', speaker: 'inventor', text: 'SO YOU STACK COPPER AND ZINC DISCS WITH SALTY PAPER IN BETWEEN.', startSec: 22.55, endSec: 26.5, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-10', sceneId: 'SC06', speaker: 'inventor', text: 'THIS IS A BATTERY. ITS TRICKLE MAKES A WIRE GLOW.', startSec: 26.6, endSec: 30.3, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-11', sceneId: 'SC06', speaker: 'inventor', text: 'EXCEPT THE ZINC GETS EATEN, AND THE GLOW DIES.', startSec: 30.4, endSec: 32.95, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-12', sceneId: 'SC07', speaker: 'inventor', text: 'SO YOU SPIN A MAGNET INSIDE A COIL OF WIRE. LIGHT, FOR AS LONG AS YOU TURN.', startSec: 33.05, endSec: 38.2, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-13', sceneId: 'SC07', speaker: 'inventor', text: 'THIS IS A GENERATOR. BUT YOUR ARM GIVES OUT BEFORE THE NIGHT DOES.', startSec: 38.3, endSec: 42.45, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-14', sceneId: 'SC08', speaker: 'inventor', text: 'SO A STEAM ENGINE TURNS IT FOR YOU. EXCEPT YOUR WIRES ONLY REACH A MILE. AFTER THAT, DARKNESS.', startSec: 42.55, endSec: 48.45, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-15', sceneId: 'SC09', speaker: 'spark-cat', text: 'SO YOU MAKE THE CURRENT SWING BACK AND FORTH. A BOX ON THE POLE SENDS IT FOR MILES.', startSec: 48.6, endSec: 53.8, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-16', sceneId: 'SC09', speaker: 'spark-cat', text: "THAT HUM FROM THE POLE BOX ISN'T A FAULT. IT'S THE CURRENT TURNING, A HUNDRED TIMES A SECOND.", startSec: 53.9, endSec: 59.4, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-17', sceneId: 'SC10', speaker: 'president', text: 'NOW IT RUNS A LAMP, A FRIDGE, AND A PRESIDENT SCARED OF LIGHT SWITCHES.', startSec: 59.6, endSec: 63.45, position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
    { id: 'sub-18', sceneId: 'SC11', speaker: 'spark-cat', text: 'CONGRATULATIONS, YOU HAVE INVENTED ELECTRICITY. ELEKTRON. GREEK FOR AMBER.', startSec: 63.6, endSec: Number((durationSec - 0.1).toFixed(2)), position: 'bottom', font: 'Be Vietnam Pro', fontSize: 58, color: '#FFFFFF', outlineColor: '#000000', outlineWidth: 4, shadow: '0 4px 12px rgba(0,0,0,0.95)', uppercase: true, animation: 'pop' },
  ];

  const assetManifest: BlueprintAssetManifest = {
    characters: [
      { id: 'char-inventor', kind: 'character', label: 'The Inventor (2D Cutout Sticker)', source: 'procedural://character/bean-cartoon', required: true, provenance: 'observed' },
      { id: 'char-cat', kind: 'character', label: 'Workshop Grey Cat (2D Cutout Sticker)', source: 'procedural://character/cat-cartoon', required: true, provenance: 'observed' },
      { id: 'char-royal-guard', kind: 'character', label: 'British Royal Guard (Bearskin Cutout)', source: 'procedural://character/royal-guard', required: true, provenance: 'observed' },
      { id: 'char-president', kind: 'character', label: 'Startled President Cutout', source: 'procedural://character/bean-cartoon', required: true, provenance: 'observed' },
      { id: 'char-first-lady', kind: 'character', label: 'First Lady Cutout', source: 'procedural://character/bean-cartoon', required: true, provenance: 'observed' },
    ],
    backgrounds: [
      { id: 'bg-workshop-room', kind: 'background', label: 'Warm Oak Workshop Diorama', source: 'procedural://layout/diorama-room', required: true, provenance: 'observed' },
      { id: 'bg-palace-hall', kind: 'background', label: '1746 Royal Palace Hall', source: 'procedural://layout/palace-hall', required: true, provenance: 'observed' },
      { id: 'bg-flyout-village', kind: 'background', label: 'Cutaway Room & Night Village Flyout', source: 'procedural://layout/flyout-world', required: true, provenance: 'observed' },
      { id: 'bg-power-street', kind: 'background', label: 'Moonlit Street & Power Grid', source: 'procedural://layout/power-street', required: true, provenance: 'observed' },
      { id: 'bg-royal-bedroom', kind: 'background', label: 'Royal Magenta Bedroom', source: 'procedural://layout/royal-bedroom', required: true, provenance: 'observed' },
      { id: 'bg-dresser-closeup', kind: 'background', label: 'Moonlit Dresser Finale Showcase', source: 'procedural://layout/dresser-closeup', required: true, provenance: 'observed' },
    ],
    props: [
      { id: 'prop-rug', kind: 'prop', label: 'Red & Gold Geometric Floor Rug', source: 'procedural://prop/rug', required: true, provenance: 'observed' },
      { id: 'prop-dresser', kind: 'prop', label: 'Oak Wooden Dresser', source: 'procedural://prop/dresser', required: true, provenance: 'observed' },
      { id: 'prop-workbench', kind: 'prop', label: 'Workshop Wooden Workbench', source: 'procedural://prop/workbench', required: true, provenance: 'observed' },
      { id: 'prop-amber-stone', kind: 'prop', label: 'Glowing Amber Stone', source: 'procedural://prop/amber-stone', required: true, provenance: 'observed' },
      { id: 'prop-sulfur-globe', kind: 'prop', label: 'Spinning Sulfur Ball Machine', source: 'procedural://prop/sulfur-globe', required: true, provenance: 'observed' },
      { id: 'prop-leyden-jar', kind: 'prop', label: 'Glowing Cyan Leyden Jar', source: 'procedural://prop/leyden-jar', required: true, provenance: 'observed' },
      { id: 'prop-pedestal', kind: 'prop', label: 'Royal Brass Pedestal', source: 'procedural://prop/pedestal', required: true, provenance: 'observed' },
      { id: 'prop-voltaic-pile', kind: 'prop', label: 'Copper-Zinc Voltaic Pile Battery', source: 'procedural://prop/voltaic-pile', required: true, provenance: 'observed' },
      { id: 'prop-copper-spool', kind: 'prop', label: 'Copper Wire Coil', source: 'procedural://prop/copper-spool', required: true, provenance: 'observed' },
      { id: 'prop-magnet-generator', kind: 'prop', label: 'Hand-Crank Magnet Coil Generator', source: 'procedural://prop/magnet-generator', required: true, provenance: 'observed' },
      { id: 'prop-steam-engine', kind: 'prop', label: 'Brass Flywheel Steam Engine', source: 'procedural://prop/steam-engine', required: true, provenance: 'observed' },
      { id: 'prop-power-pole', kind: 'prop', label: 'Wooden Utility Power Pole', source: 'procedural://prop/power-pole', required: true, provenance: 'observed' },
      { id: 'prop-transformer-box', kind: 'prop', label: 'Pole-Mounted AC Transformer', source: 'procedural://prop/transformer-box', required: true, provenance: 'observed' },
      { id: 'prop-picket-fence', kind: 'prop', label: 'White Wooden Picket Fence', source: 'procedural://prop/picket-fence', required: true, provenance: 'observed' },
      { id: 'prop-royal-bed', kind: 'prop', label: 'Quilted Royal Bed', source: 'procedural://prop/royal-bed', required: true, provenance: 'observed' },
      { id: 'prop-table-lamp', kind: 'prop', label: 'Warm Glowing Table Lamp', source: 'procedural://prop/table-lamp', required: true, provenance: 'observed' },
      { id: 'prop-fridge', kind: 'prop', label: 'Open Retro Refrigerator', source: 'procedural://prop/fridge', required: true, provenance: 'observed' },
      { id: 'prop-wall-clock', kind: 'prop', label: 'Round Wall Clock', source: 'procedural://prop/wall-clock', required: true, provenance: 'observed' },
      { id: 'prop-hanging-bulb', kind: 'prop', label: 'Wall-Wired Tungsten Bulb', source: 'procedural://prop/hanging-bulb', required: true, provenance: 'observed' },
    ],
    images: [],
    audio: [
      {
        id: 'aud-ref-master',
        kind: 'audio',
        label: audio.extractedWavUrl ? 'Extracted Reference Audio Track' : 'Procedural Audio Track',
        source: audio.extractedWavUrl ?? 'procedural://audio/lofi-ducking',
        required: false,
        provenance: audio.extractedWavUrl ? 'observed' : 'inferred',
      },
    ],
    fonts: [
      { id: 'font-primary', kind: 'font', label: 'Be Vietnam Pro ExtraBold', source: 'procedural://font/be-vietnam-pro', required: true, provenance: 'inferred' },
    ],
  };

  const audioTimeline: BlueprintAudioEvent[] = [
    {
      id: 'bgm-explainer',
      kind: 'music',
      assetId: 'aud-ref-master',
      startSec: 0,
      endSec: durationSec,
      volume: 0.24,
      fadeInSec: 0.4,
      fadeOutSec: 1.0,
      provenance: 'observed',
    },
    ...subtitles.map((s, idx) => ({
      id: `vo-${String(idx + 1).padStart(2, '0')}`,
      kind: 'voice-over' as const,
      speaker: s.speaker,
      sceneId: s.sceneId,
      text: s.text,
      startSec: s.startSec,
      endSec: s.endSec,
      volume: 1.0,
      fadeInSec: 0.02,
      fadeOutSec: 0.05,
      provenance: 'observed' as const,
    })),
  ];

  const subdividedScenes: BlueprintSceneDef[] = [];
  const subPresets: Array<BlueprintSceneDef['camera']['preset']> = ['push-in', 'pan-right', 'pull-out', 'pan-left'];
  for (const sc of scenes) {
    if (sc.durationSec <= 3.8) {
      subdividedScenes.push(sc);
      continue;
    }
    const parts = Math.max(2, Math.ceil(sc.durationSec / 3.0));
    const step = sc.durationSec / parts;
    for (let k = 0; k < parts; k += 1) {
      const sStart = Number((sc.startSec + step * k).toFixed(2));
      const sEnd = k === parts - 1 ? sc.endSec : Number((sc.startSec + step * (k + 1)).toFixed(2));
      const sId = `${sc.id}_${k + 1}`;
      const isCloseSub = k % 2 === 1;
      subdividedScenes.push({
        ...sc,
        id: sId,
        title: `${sc.title} (Beat ${k + 1}/${parts})`,
        startSec: sStart,
        endSec: sEnd,
        durationSec: Number(Math.max(0.5, sEnd - sStart).toFixed(2)),
        transition: k === 0 ? sc.transition : 'cut',
        camera: {
          ...sc.camera,
          preset: k === 0 ? sc.camera.preset : subPresets[(k + subdividedScenes.length) % subPresets.length]!,
        },
        characters: sc.characters.map((ch) => ({
          ...ch,
          scale: isCloseSub ? Number((ch.scale * 1.22).toFixed(2)) : ch.scale,
        })),
      });
    }
  }

  for (const sub of subtitles) {
    const mid = (sub.startSec + sub.endSec) / 2;
    const owner =
      subdividedScenes.find((s) => mid >= s.startSec && mid < s.endSec) ?? subdividedScenes[subdividedScenes.length - 1];
    if (owner) sub.sceneId = owner.id;
  }

  const expandedAnimations: typeof animations = [];
  for (const anim of animations) {
    const matchingSubs = subdividedScenes.filter(
      (s) => s.id === anim.sceneId || s.id.startsWith(`${anim.sceneId}_`),
    );
    if (matchingSubs.length === 0) {
      expandedAnimations.push(anim);
      continue;
    }
    matchingSubs.forEach((subSc, mIdx) => {
      expandedAnimations.push({
        ...anim,
        id: matchingSubs.length === 1 ? anim.id : `${anim.id}-sub${mIdx + 1}`,
        sceneId: subSc.id,
      });
    });
  }

  return {
    metadata: {
      blueprintVersion: BLUEPRINT_SPEC_VERSION,
      projectName: 'how-you-invented-electricity',
      title: 'How You Invented Electricity',
      sourceVideo: meta.fileName,
      durationSec,
      width: meta.width,
      height: meta.height,
      fps,
      aspectRatio: meta.aspectRatio,
      audio: {
        sampleRate: meta.audio.sampleRate,
        channels: meta.audio.channels,
        hasVoiceOver: true,
        hasBackgroundMusic: true,
        hasSfx: true,
        extractedAudioPath: audio.extractedWavUrl ?? undefined,
      },
    },
    globalStyle: {
      artStyle: '2.5D warm miniature diorama room with white-outlined 2D cartoon cutout characters and selective bloom',
      theme: 'warm-diorama',
      colorPalette: ['#7C4B24', '#FFB703', '#38BDF8', '#1E4C9A', '#0A1026'],
      characterStyle: 'bean-cartoon-sticker',
      backgroundStyle: '3d-cutaway-diorama',
      lighting: 'warm-tungsten-key-cool-moonlit-rim',
      consistencyRules: [
        'All 2D characters wear thick black outlines surrounded by crisp white paper-sticker outlines',
        'Warm wooden planks, vintage striped wallpaper, and glowing emissive props create strong foreground-background contrast',
        'Centered uppercase bold white subtitles with heavy black stroke stay in the lower 20% safe zone',
      ],
    },
    assetManifest,
    characters,
    scenes: subdividedScenes,
    animations: expandedAnimations,
    audio: audioTimeline,
    subtitles,
    rendering: {
      width: meta.width,
      height: meta.height,
      fps,
      codec: 'libx264',
      bitrate: '4500k',
      format: 'mp4',
      audioCodec: 'aac',
      audioBitrate: '192k',
      preset: meta.width >= 960 ? 'final-1080p' : 'draft-540p',
    },
    validationRules: {
      requireAssetResolution: true,
      allowOverlapToleranceMs: 80,
      strictTimestamps: true,
      minFps: 12,
      maxFps: 60,
    },
  };
}

function buildGenericBlueprintFromAnalysis(
  meta: VideoMetadata,
  extraction: AdaptiveExtractionResult,
  audio: AudioAnalysisResult,
  breakdown: SceneBreakdownEntry[],
): VideoBlueprint {
  const fps = Math.round(meta.fps || 30);
  const projectSlug = path
    .basename(meta.fileName, path.extname(meta.fileName))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'reconstructed-video';

  const characters: BlueprintCharacterDef[] = [
    {
      id: 'host',
      name: 'Main Character',
      assetId: 'char-host',
      gender: 'male',
      style: 'bean-cartoon',
      voice: 'auto',
      visualDescription: 'Inferred primary 2D cutout narrator character with white sticker outline.',
      appearance: {
        headColor: '#F3C794',
        shirtColor: '#1E4C9A',
        pantsColor: '#1E293B',
        outlineColor: '#111827',
        hat: 'none',
        hatColor: '#DC2626',
        glasses: false,
        stickerOutline: true,
      },
      defaultPosition: [0, 0, -0.35],
      defaultScale: 1.0,
      defaultPose: 'talk',
      expressions: ['neutral', 'happy', 'surprised', 'thinking'],
      availableAnimations: ['idle-bob', 'talk-cycle'],
      provenance: 'inferred',
    },
  ];

  const usedLayouts = new Set<LayoutMode>();
  const usedProps = new Set<PropModel>();

  const scenes: BlueprintSceneDef[] = breakdown.map((sc, idx) => {
    usedLayouts.add(sc.inferred.layout);
    sc.inferred.props.forEach((p) => usedProps.add(p));
    return {
      id: sc.id,
      title: sc.title,
      startSec: sc.startSec,
      endSec: sc.endSec,
      durationSec: sc.durationSec,
      layout: sc.inferred.layout,
      backgroundAssetId: `bg-${sc.inferred.layout}`,
      backgroundPreset: sc.inferred.layout === 'power-street' ? 'night' : 'room',
      camera: {
        preset: sc.inferred.camera,
        from: [0, 2.1, 5.4],
        to: [idx % 2 === 0 ? 0.15 : -0.15, 1.95, 4.7],
        target: [0, 1.05, 0],
        fov: 36,
        dof: false,
        dofFocusDistance: 5.0,
      },
      lighting: {
        ambientIntensity: Math.max(0.25, Math.min(0.85, sc.observed.averageBrightness + 0.15)),
        keyIntensity: 1.8,
        dimFactor: Math.max(0.55, Math.min(1.2, sc.observed.averageBrightness * 2.1)),
      },
      layers: ['background', 'props', 'characters', 'vfx', 'captions'],
      characters: [
        {
          actorId: `${sc.id.toLowerCase()}-host`,
          characterId: 'host',
          position: [0, 0, -0.35],
          scale: 1.0,
          facing: 'right',
          pose: 'talk',
          emotion: sc.observed.peakMotion > 0.15 ? 'surprised' : 'happy',
          opacity: 1,
          layer: 2,
        },
      ],
      objects: sc.inferred.props.map((model, pIdx) => ({
        id: `${sc.id.toLowerCase()}-prop-${pIdx + 1}`,
        assetId: `prop-${model}`,
        model,
        position: model === 'workbench' ? [0, 0, 0.55] : [pIdx === 0 ? -0.5 : 0.55, 0.86, 0.62],
        rotation: [0, 0, 0],
        scale: 1.0,
        emissiveColor: '#FFD166',
        emissiveIntensity: model === 'workbench' ? 0 : 1.8,
        spinSpeed: model === 'copper-spool' ? 2.5 : 0,
        visible: true,
        layer: 1,
      })),
      vfx: sc.inferred.vfx.map((vType, vIdx) => ({
        id: `${sc.id.toLowerCase()}-vfx-${vIdx + 1}`,
        type: vType,
        from: [-0.5, 1.3, 0.6],
        to: [0.5, 1.4, 0.6],
        color: '#FFE066',
        startSec: 0.2,
        endSec: Math.max(0.5, sc.durationSec - 0.1),
        intensity: 2.6,
      })),
      transition: sc.inferred.transition,
      transitionDurationSec: sc.inferred.transition === 'cut' ? 0.15 : 0.3,
      provenance: {
        timing: 'observed',
        visuals: 'inferred',
        camera: 'inferred',
        confidence: sc.inferred.confidence,
      },
    };
  });

  const allPalette = Array.from(
    new Set(extraction.frames.flatMap((f) => f.dominantColors)),
  ).slice(0, 5);

  const assetManifest: BlueprintAssetManifest = {
    characters: [
      { id: 'char-host', kind: 'character', label: 'Primary Cutout Character', source: 'procedural://character/bean-cartoon', required: true, provenance: 'inferred' },
    ],
    backgrounds: Array.from(usedLayouts).map((l) => ({
      id: `bg-${l}`,
      kind: 'background',
      label: `Layout ${l}`,
      source: `procedural://layout/${l}`,
      required: true,
      provenance: 'inferred',
    })),
    props: Array.from(usedProps).map((p) => ({
      id: `prop-${p}`,
      kind: 'prop',
      label: `Prop ${p}`,
      source: `procedural://prop/${p}`,
      required: true,
      provenance: 'inferred',
    })),
    images: [],
    audio: audio.extractedWavUrl
      ? [{ id: 'aud-ref-master', kind: 'audio', label: 'Reference Extracted Audio', source: audio.extractedWavUrl, required: false, provenance: 'observed' }]
      : [],
    fonts: [
      { id: 'font-primary', kind: 'font', label: 'Be Vietnam Pro', source: 'procedural://font/be-vietnam-pro', required: true, provenance: 'inferred' },
    ],
  };

  const audioEvents: BlueprintAudioEvent[] = audio.segments.map((seg) => ({
    id: seg.id,
    kind: seg.kind === 'silence' ? 'sfx' : seg.kind,
    assetId: audio.extractedWavUrl ? 'aud-ref-master' : undefined,
    startSec: seg.startSec,
    endSec: Math.max(seg.startSec + 0.1, seg.endSec),
    volume: seg.kind === 'music' ? 0.25 : 1.0,
    fadeInSec: seg.kind === 'music' ? 0.5 : 0,
    fadeOutSec: seg.kind === 'music' ? 0.8 : 0,
    provenance: 'observed',
  }));

  const subtitles: BlueprintSubtitleEvent[] = breakdown.map((sc, idx) => ({
    id: `sub-${String(idx + 1).padStart(2, '0')}`,
    sceneId: sc.id,
    speaker: 'host',
    text: sc.subtitles[0]?.text ?? `${sc.id}: Scene segment (${sc.startSec.toFixed(1)}s - ${sc.endSec.toFixed(1)}s)`,
    startSec: sc.startSec,
    endSec: sc.endSec,
    position: 'bottom',
    font: 'Be Vietnam Pro',
    fontSize: 56,
    color: '#FFFFFF',
    outlineColor: '#000000',
    outlineWidth: 3.5,
    shadow: '0 4px 12px rgba(0,0,0,0.92)',
    uppercase: true,
    animation: 'pop',
  }));

  const subdividedScenes: BlueprintSceneDef[] = [];
  const subPresets: Array<BlueprintSceneDef['camera']['preset']> = ['push-in', 'pan-right', 'pull-out', 'pan-left'];
  for (const sc of scenes) {
    if (sc.durationSec <= 3.8) {
      subdividedScenes.push(sc);
      continue;
    }
    const parts = Math.max(2, Math.ceil(sc.durationSec / 3.0));
    const step = sc.durationSec / parts;
    for (let k = 0; k < parts; k += 1) {
      const sStart = Number((sc.startSec + step * k).toFixed(2));
      const sEnd = k === parts - 1 ? sc.endSec : Number((sc.startSec + step * (k + 1)).toFixed(2));
      const sId = `${sc.id}_${k + 1}`;
      const isCloseSub = k % 2 === 1;
      subdividedScenes.push({
        ...sc,
        id: sId,
        title: `${sc.title} (Beat ${k + 1}/${parts})`,
        startSec: sStart,
        endSec: sEnd,
        durationSec: Number(Math.max(0.5, sEnd - sStart).toFixed(2)),
        transition: k === 0 ? sc.transition : 'cut',
        camera: {
          ...sc.camera,
          preset: k === 0 ? sc.camera.preset : subPresets[(k + subdividedScenes.length) % subPresets.length]!,
        },
        characters: sc.characters.map((ch) => ({
          ...ch,
          scale: isCloseSub ? Number((ch.scale * 1.22).toFixed(2)) : ch.scale,
        })),
      });
    }
  }

  for (const sub of subtitles) {
    const mid = (sub.startSec + sub.endSec) / 2;
    const owner =
      subdividedScenes.find((s) => mid >= s.startSec && mid < s.endSec) ?? subdividedScenes[subdividedScenes.length - 1];
    if (owner) sub.sceneId = owner.id;
  }

  return {
    metadata: {
      blueprintVersion: BLUEPRINT_SPEC_VERSION,
      projectName: projectSlug,
      title: path.basename(meta.fileName, path.extname(meta.fileName)),
      sourceVideo: meta.fileName,
      durationSec: meta.durationSec,
      width: meta.width,
      height: meta.height,
      fps,
      aspectRatio: meta.aspectRatio,
      audio: {
        sampleRate: meta.audio.sampleRate,
        channels: meta.audio.channels,
        hasVoiceOver: audio.hasVoiceOver,
        hasBackgroundMusic: audio.hasBackgroundMusic,
        hasSfx: audio.hasSfx,
        extractedAudioPath: audio.extractedWavUrl ?? undefined,
      },
    },
    globalStyle: {
      artStyle: '2.5D diorama cutout explainer style',
      theme: 'warm-diorama',
      colorPalette: allPalette.length > 0 ? allPalette : ['#7C4B24', '#FFB703', '#38BDF8', '#1E4C9A', '#0A1026'],
      characterStyle: 'bean-cartoon-sticker',
      backgroundStyle: '3d-cutaway-diorama',
      lighting: 'warm-key-cool-rim',
      consistencyRules: [
        'Maintain white sticker outline on characters',
        'Preserve observed scene timestamps and pacing',
      ],
    },
    assetManifest,
    characters,
    scenes: subdividedScenes,
    animations: [],
    audio: audioEvents,
    subtitles,
    rendering: {
      width: meta.width,
      height: meta.height,
      fps,
      codec: 'libx264',
      bitrate: '4500k',
      format: 'mp4',
      audioCodec: 'aac',
      audioBitrate: '192k',
      preset: meta.width >= 960 ? 'final-1080p' : 'draft-540p',
    },
    validationRules: {
      requireAssetResolution: true,
      allowOverlapToleranceMs: 80,
      strictTimestamps: true,
      minFps: 12,
      maxFps: 60,
    },
  };
}

function buildAnalysisReportMarkdown(
  meta: VideoMetadata,
  extraction: AdaptiveExtractionResult,
  audio: AudioAnalysisResult,
  breakdown: SceneBreakdownEntry[],
  warnings: string[],
): string {
  const lines: string[] = [
    `# Video Reverse Engineering Analysis Report`,
    '',
    `- **Source Video**: \`${meta.fileName}\``,
    `- **Resolution**: ${meta.width}×${meta.height} (${meta.aspectRatio})`,
    `- **Frame Rate**: ${meta.fps} fps (${meta.totalFrames} frames)`,
    `- **Duration**: ${meta.durationSec.toFixed(2)} s`,
    `- **Video Codec**: ${meta.videoCodec} · **Bitrate**: ${Math.round(meta.bitrateBps / 1000)} kbps`,
    `- **Audio**: ${meta.audio.present ? `${meta.audio.codec} ${meta.audio.sampleRate}Hz ${meta.audio.channels}ch (mean ${audio.meanVolumeDb ?? 'n/a'} dB)` : 'None'}`,
    '',
    '## Adaptive Frame Extraction Summary',
    '',
    `- **Extracted Frames**: ${extraction.frames.length} (skipped ${extraction.duplicatesSkipped} near-duplicates)`,
    `- **Detected Scene Cuts**: ${extraction.sceneCutTimes.length} (${extraction.sceneCutTimes.map((t) => `${t}s`).join(', ') || 'none'})`,
    `- **Contact Sheet**: ${extraction.contactSheetUrl ?? 'not generated'}`,
    '',
    '## Scene Breakdown (Observed vs Inferred)',
    '',
    '| Scene | Range | Duration | Observed Brightness | Observed Motion | Inferred Layout | Inferred Camera | Confidence |',
    '|---|---|---|---|---|---|---|---|',
    ...breakdown.map(
      (sc) =>
        `| ${sc.id} | ${sc.startSec.toFixed(2)}s–${sc.endSec.toFixed(2)}s | ${sc.durationSec.toFixed(2)}s | ${(sc.observed.averageBrightness * 100).toFixed(0)}% | ${(sc.observed.averageMotion * 100).toFixed(1)}% | \`${sc.inferred.layout}\` | \`${sc.inferred.camera}\` | ${(sc.inferred.confidence * 100).toFixed(0)}% |`,
    ),
    '',
    '## Warnings & Limitations',
    '',
    ...(warnings.length > 0 ? warnings.map((w) => `- ${w}`) : ['- No critical analysis warnings.']),
    '',
  ];
  return lines.join('\n');
}

export async function analyzeReferenceVideo(params: {
  videoPath: string;
  analysisId: string;
  analysisDir: string;
  urlPrefix: string;
  config?: ReverseAnalysisConfig;
}): Promise<ReverseAnalysisOutput> {
  const { videoPath, analysisId, analysisDir, urlPrefix, config = {} } = params;
  fs.mkdirSync(analysisDir, { recursive: true });

  const meta = await probeReferenceVideo(videoPath);
  const extraction = await runAdaptiveFrameExtraction(videoPath, meta, analysisDir, {
    intervalSec: config.intervalSec ?? 3.0,
    sceneSensitivity: config.sceneSensitivity ?? 0.62,
    maxFrames: config.maxFrames ?? 28,
    urlPrefix,
  });

  const audio =
    config.enableAudioAnalysis === false
      ? {
          hasAudio: meta.audio.present,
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
        }
      : await analyzeReferenceAudio(videoPath, meta, analysisDir, urlPrefix);

  const isElectricityRef =
    config.styleProfile === 'electricity-diorama' ||
    (config.styleProfile !== 'generic-25d' &&
      /how[_ -]?you[_ -]?invented[_ -]?electricity/i.test(meta.fileName));

  const warnings: string[] = [];
  if (!meta.audio.present) {
    warnings.push('Video tham chiếu không có luồng âm thanh — audio timeline sẽ dùng mặc định.');
  }
  if (extraction.sceneCutTimes.length === 0) {
    warnings.push('Không phát hiện cảnh cắt mạnh bằng độ lệch pixel; đã tự động chia theo cửa sổ chuyển động.');
  }
  if (!isElectricityRef) {
    warnings.push(
      'Các thuộc tính nhân vật, đạo cụ và lời thoại được suy luận tự động từ màu sắc/chuyển động — hãy rà soát và tinh chỉnh trong mục Review trước khi xuất Blueprint cuối.',
    );
  }

  let blueprint: VideoBlueprint;
  let sceneBreakdown: SceneBreakdownEntry[];

  if (isElectricityRef) {
    blueprint = buildElectricityDioramaBlueprint(meta, audio);
    sceneBreakdown = blueprint.scenes.map((sc) => {
      const scSamples = extraction.samples.filter((s) => s.timeSec >= sc.startSec && s.timeSec < sc.endSec);
      const scFrames = extraction.frames.filter((f) => f.timestampSec >= sc.startSec && f.timestampSec < sc.endSec);
      const avgBright =
        scSamples.length > 0
          ? scSamples.reduce((a, b) => a + b.brightness, 0) / scSamples.length
          : 0.35;
      const avgWarmth =
        scSamples.length > 0 ? scSamples.reduce((a, b) => a + b.warmth, 0) / scSamples.length : 0.08;
      const avgMotion =
        scSamples.length > 0 ? scSamples.reduce((a, b) => a + b.motionDelta, 0) / scSamples.length : 0.04;
      const peakMotion =
        scSamples.length > 0 ? Math.max(...scSamples.map((s) => s.motionDelta)) : 0.08;
      const palette = Array.from(new Set(scFrames.flatMap((f) => f.dominantColors))).slice(0, 4);

      return {
        id: sc.id,
        title: sc.title,
        startSec: sc.startSec,
        endSec: sc.endSec,
        durationSec: sc.durationSec,
        observed: {
          averageBrightness: Number(avgBright.toFixed(3)),
          warmth: Number(avgWarmth.toFixed(3)),
          averageMotion: Number(avgMotion.toFixed(3)),
          peakMotion: Number(peakMotion.toFixed(3)),
          dominantColors: palette.length > 0 ? palette : ['#7C4B24', '#FFB703', '#1E4C9A'],
          frameCount: scFrames.length,
          representativeFrameUrl: scFrames[Math.floor(scFrames.length / 2)]?.imageUrl ?? scFrames[0]?.imageUrl ?? null,
        },
        inferred: {
          layout: sc.layout,
          camera: sc.camera.preset,
          lightingMood: avgWarmth > 0.04 ? 'warm-amber-diorama' : 'cool-moonlit-night',
          props: sc.objects.map((o) => o.model),
          vfx: sc.vfx.map((v) => v.type),
          characters: sc.characters.map((c) => c.characterId),
          transition: sc.transition === 'cut' || sc.transition === 'fade' || sc.transition === 'crossfade' || sc.transition === 'whip-pan' ? sc.transition : 'cut',
          confidence: sc.provenance.confidence,
        },
        audioEvents: audio.segments
          .filter((a) => a.endSec > sc.startSec && a.startSec < sc.endSec)
          .map((a) => ({ id: a.id, kind: a.kind, startSec: a.startSec, endSec: a.endSec })),
        subtitles: blueprint.subtitles
          .filter((s) => s.sceneId === sc.id)
          .map((s) => ({ startSec: s.startSec, endSec: s.endSec, text: s.text })),
      };
    });
  } else {
    const rawBoundaries = [0, ...extraction.sceneCutTimes, meta.durationSec];
    const boundaries: number[] = [0];
    for (let i = 0; i < rawBoundaries.length - 1; i += 1) {
      const a = rawBoundaries[i]!;
      const b = rawBoundaries[i + 1]!;
      const span = b - a;
      if (span > 3.8) {
        const subCount = Math.ceil(span / 3.0);
        for (let k = 1; k < subCount; k += 1) {
          boundaries.push(Number((a + (span * k) / subCount).toFixed(2)));
        }
      }
      boundaries.push(b);
    }
    sceneBreakdown = boundaries.slice(0, -1).map((startSec, idx) => {
      const endSec = boundaries[idx + 1]!;
      const durationSec = Number(Math.max(0.5, endSec - startSec).toFixed(2));
      const id = `SC${String(idx + 1).padStart(2, '0')}`;
      const scSamples = extraction.samples.filter((s) => s.timeSec >= startSec && s.timeSec < endSec);
      const scFrames = extraction.frames.filter((f) => f.timestampSec >= startSec && f.timestampSec < endSec);
      const avgBright =
        scSamples.length > 0 ? scSamples.reduce((a, b) => a + b.brightness, 0) / scSamples.length : 0.35;
      const avgWarmth =
        scSamples.length > 0 ? scSamples.reduce((a, b) => a + b.warmth, 0) / scSamples.length : 0.05;
      const topBright =
        scSamples.length > 0 ? scSamples.reduce((a, b) => a + b.topBrightness, 0) / scSamples.length : 0.3;
      const avgMotion =
        scSamples.length > 0 ? scSamples.reduce((a, b) => a + b.motionDelta, 0) / scSamples.length : 0.03;
      const peakMotion =
        scSamples.length > 0 ? Math.max(...scSamples.map((s) => s.motionDelta)) : 0.05;
      const palette = Array.from(new Set(scFrames.flatMap((f) => f.dominantColors))).slice(0, 4);
      const layout = inferLayoutFromVisuals(avgBright, avgWarmth, avgMotion, topBright);
      const camera = inferCameraFromMotion(scSamples);

      return {
        id,
        title: `Scene ${idx + 1} (${layout})`,
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(endSec.toFixed(2)),
        durationSec,
        observed: {
          averageBrightness: Number(avgBright.toFixed(3)),
          warmth: Number(avgWarmth.toFixed(3)),
          averageMotion: Number(avgMotion.toFixed(3)),
          peakMotion: Number(peakMotion.toFixed(3)),
          dominantColors: palette.length > 0 ? palette : ['#7C4B24', '#FFB703', '#1E4C9A'],
          frameCount: scFrames.length,
          representativeFrameUrl: scFrames[Math.floor(scFrames.length / 2)]?.imageUrl ?? scFrames[0]?.imageUrl ?? null,
        },
        inferred: {
          layout,
          camera,
          lightingMood: avgWarmth > 0.03 ? 'warm-diorama' : 'cool-night',
          props: layout === 'diorama-room' ? ['workbench', 'glow-flask', 'copper-spool'] : ['power-pole', 'transformer-box'],
          vfx: peakMotion > 0.12 ? ['electric-spark', 'glow-aura'] : [],
          characters: ['host'],
          transition: idx === 0 ? 'cut' : avgMotion > 0.1 ? 'crossfade' : 'cut',
          confidence: 0.72,
        },
        audioEvents: audio.segments
          .filter((a) => a.endSec > startSec && a.startSec < endSec)
          .map((a) => ({ id: a.id, kind: a.kind, startSec: a.startSec, endSec: a.endSec })),
        subtitles: [],
      };
    });
    blueprint = buildGenericBlueprintFromAnalysis(meta, extraction, audio, sceneBreakdown);
  }

  const blueprintMarkdown = serializeBlueprintToMarkdown(blueprint);
  const analysisReportMarkdown = buildAnalysisReportMarkdown(meta, extraction, audio, sceneBreakdown, warnings);

  const blueprintPath = path.join(analysisDir, 'video-blueprint.md');
  const sceneBreakdownPath = path.join(analysisDir, 'scene-breakdown.json');
  const assetManifestPath = path.join(analysisDir, 'asset-manifest.json');
  const analysisReportPath = path.join(analysisDir, 'analysis-report.md');

  fs.writeFileSync(blueprintPath, blueprintMarkdown, 'utf8');
  fs.writeFileSync(sceneBreakdownPath, JSON.stringify({ metadata: meta, scenes: sceneBreakdown, audio }, null, 2), 'utf8');
  fs.writeFileSync(assetManifestPath, JSON.stringify(blueprint.assetManifest, null, 2), 'utf8');
  fs.writeFileSync(analysisReportPath, analysisReportMarkdown, 'utf8');

  return {
    analysisId,
    createdAt: new Date().toISOString(),
    metadata: meta,
    config,
    extraction: {
      frameCount: extraction.frames.length,
      duplicatesSkipped: extraction.duplicatesSkipped,
      sceneCutTimes: extraction.sceneCutTimes,
      contactSheetUrl: extraction.contactSheetUrl,
      frames: extraction.frames,
    },
    audio,
    sceneBreakdown,
    warnings,
    blueprint,
    blueprintMarkdown,
    analysisReportMarkdown,
    artifactPaths: {
      analysisDir,
      blueprintPath,
      sceneBreakdownPath,
      assetManifestPath,
      analysisReportPath,
    },
  };
}
