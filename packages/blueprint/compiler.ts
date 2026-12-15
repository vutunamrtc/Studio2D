import {
  buildSrt,
  buildTimeline,
  PropModelSchema,
  type Actor3D,
  type Character,
  type Line,
  type Project,
  type Prop3D,
  type Script,
  type Shot,
  type SubtitleStyle,
  type Timeline,
  type VfxEvent,
} from '../core/index.js';
import type { VideoBlueprint } from './schema.js';

export interface CompiledBlueprintProject {
  project: Project;
  script: Script;
  characters: Character[];
  timeline: Timeline;
  srt: string;
}

function toKebabSlug(raw: string): string {
  const s = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'blueprint-project';
}

/**
 * Deterministically compiles a validated VideoBlueprint into a native Studio2D Project,
 * Script, Character[], Timeline, and SRT subtitle track — completely independent of AI.
 */
export function compileBlueprintToProject(
  blueprint: VideoBlueprint,
  options: {
    assetOverrides?: Readonly<Record<string, string>>;
  } = {},
): CompiledBlueprintProject {
  const fps = Math.round(blueprint.rendering.fps || blueprint.metadata.fps || 30);
  const overrides = options.assetOverrides ?? {};

  const characters: Character[] = blueprint.characters.map((ch) => ({
    id: ch.id,
    name: ch.name,
    gender: ch.gender,
    style: ch.style,
    voice: ch.voice,
    appearance: {
      headColor: ch.appearance.headColor,
      shirtColor: ch.appearance.shirtColor,
      pantsColor: ch.appearance.pantsColor,
      outlineColor: ch.appearance.outlineColor,
      hat: ch.appearance.hat,
      hatColor: ch.appearance.hatColor,
      glasses: ch.appearance.glasses,
      stickerOutline: ch.appearance.stickerOutline,
      scarfColor: ch.appearance.scarfColor,
      apronColor: ch.appearance.apronColor,
      furColor: ch.appearance.furColor,
    },
  }));

  const defaultSpeaker = characters[0]?.id ?? 'narrator';

  // Derive global subtitle style from the first subtitle entry (if present)
  const firstSub = blueprint.subtitles[0];
  const subtitleStyle: SubtitleStyle | undefined = firstSub
    ? {
        uppercase: firstSub.uppercase,
        font: firstSub.font,
        color: firstSub.color,
        highlightColor: firstSub.color === '#FFFFFF' ? '#FFFFFF' : '#FFD166',
        outlineColor: firstSub.outlineColor,
        outlineWidth: firstSub.outlineWidth,
        position: firstSub.position,
        animation: firstSub.animation,
      }
    : undefined;

  const shots: Shot[] = blueprint.scenes.map((scene) => {
    const durationMs = Math.max(300, Math.round((scene.endSec - scene.startSec) * 1000));

    // Attach subtitles whose midpoint falls inside this scene (or explicitly linked by sceneId)
    const sceneSubs = blueprint.subtitles
      .filter((sub) => {
        if (sub.sceneId) return sub.sceneId === scene.id;
        const mid = (sub.startSec + sub.endSec) / 2;
        return mid >= scene.startSec && mid < scene.endSec;
      })
      .sort((a, b) => a.startSec - b.startSec);

    const lines: Line[] = sceneSubs.map((sub) => {
      const relStartMs = Math.max(0, Math.round((sub.startSec - scene.startSec) * 1000));
      const relEndMs = Math.max(relStartMs + 120, Math.min(durationMs, Math.round((sub.endSec - scene.startSec) * 1000)));
      const speakerId =
        sub.speaker && characters.some((c) => c.id === sub.speaker)
          ? sub.speaker
          : (scene.characters[0]?.characterId ?? defaultSpeaker);
      return {
        speaker: speakerId,
        text: sub.text,
        emotion: scene.characters.find((c) => c.characterId === speakerId)?.emotion ?? 'neutral',
        pose: scene.characters.find((c) => c.characterId === speakerId)?.pose ?? 'talk',
        pauseAfterMs: 0,
        explicitStartMs: relStartMs,
        explicitEndMs: relEndMs,
      };
    });

    const actors: Actor3D[] = scene.characters.map((ch) => ({
      id: ch.actorId,
      characterId: ch.characterId,
      type: 'sticker-2d',
      position: ch.position,
      rotation: ch.rotation,
      scale: ch.scale,
      facing: ch.facing,
      emotion: ch.emotion,
      pose: ch.pose,
      opacity: ch.opacity,
      layer: ch.layer,
    }));

    const props: Prop3D[] = scene.objects.map((obj) => {
      let resolvedModel = obj.model;
      const overrideVal = obj.assetId ? overrides[obj.assetId] : undefined;
      if (overrideVal && overrideVal.startsWith('procedural://prop/')) {
        const candidate = overrideVal.replace('procedural://prop/', '');
        const parsedModel = PropModelSchema.safeParse(candidate);
        if (parsedModel.success) resolvedModel = parsedModel.data;
      }
      return {
        id: obj.id,
        model: resolvedModel,
        label: obj.label,
        position: obj.position,
        rotation: obj.rotation,
        scale: obj.scale,
        emissiveColor: obj.emissiveColor,
        emissiveIntensity: obj.emissiveIntensity,
        spinSpeed: obj.spinSpeed,
        visible: obj.visible,
        layer: obj.layer,
      };
    });

    const vfx: VfxEvent[] = scene.vfx.map((v) => ({
      id: v.id,
      type: v.type,
      from: v.from,
      to: v.to,
      color: v.color,
      startFrame: Math.max(0, Math.round(v.startSec * fps)),
      endFrame: Math.max(1, Math.round(v.endSec * fps)),
      intensity: v.intensity,
    }));

    const animations = blueprint.animations
      .filter((a) => a.sceneId === scene.id)
      .map((a) => ({
        id: a.id,
        targetType: a.targetType,
        targetId: a.targetId,
        property: a.property,
        startSec: a.startSec,
        endSec: a.endSec,
        from: a.from,
        to: a.to,
        easing: a.easing,
        loop: a.loop,
        keyframes: a.keyframes,
      }));

    const shotCharacters = scene.characters.slice(0, 3).map((ch, idx) => ({
      characterId: ch.characterId,
      slot: (idx === 0 ? 'center' : idx === 1 ? 'left' : 'right') as 'left' | 'center' | 'right',
      facing: ch.facing,
      scale: Math.max(0.5, Math.min(1.8, ch.scale)),
      initialPose: ch.pose,
      initialEmotion: ch.emotion,
    }));

    return {
      id: scene.id,
      title: scene.title,
      layout: scene.layout,
      background: {
        kind: 'svg-2d',
        presetId: scene.backgroundPreset || 'room',
        parallaxDepth: 0.35,
      },
      camera: scene.camera.preset,
      cameraRig: {
        preset: scene.camera.preset,
        from: scene.camera.from,
        to: scene.camera.to,
        target: scene.camera.target,
        targetTo: scene.camera.targetTo,
        fov: scene.camera.fov,
        dof: scene.camera.dof,
        dofFocusDistance: scene.camera.dofFocusDistance,
      },
      shotSize: 'medium',
      foregroundDesk: props.some((p) => p.model === 'workbench'),
      glowProp: props.some((p) => p.emissiveIntensity > 1) ? 'lamp' : 'none',
      transition: scene.transition,
      transitionDurationMs: Math.round(scene.transitionDurationSec * 1000),
      lightingOverride: scene.lighting,
      characters: shotCharacters,
      actors,
      props,
      vfx,
      animations,
      lines,
      minDurationMs: durationMs,
      explicitDurationMs: durationMs,
    };
  });

  const script: Script = {
    title: blueprint.metadata.title,
    aspectRatio: blueprint.metadata.aspectRatio,
    music: blueprint.metadata.audio.hasBackgroundMusic ? 'lofi' : 'none',
    musicVolume: 0.18,
    captionsEnabled: blueprint.subtitles.length > 0,
    subtitleStyle,
    theme: blueprint.globalStyle.theme || 'warm-diorama',
    shots,
  };

  const timeline = buildTimeline(script, {}, {
    fps,
    preset: blueprint.rendering.preset,
    aspectRatio: blueprint.metadata.aspectRatio,
  });
  const srt = buildSrt(timeline);

  const nowIso = new Date().toISOString();
  const project: Project = {
    id: toKebabSlug(blueprint.metadata.projectName),
    name: blueprint.metadata.title,
    createdAt: nowIso,
    updatedAt: nowIso,
    preset: blueprint.rendering.preset,
    fps,
    characters,
    script,
    audioMap: {},
  };

  return { project, script, characters, timeline, srt };
}
