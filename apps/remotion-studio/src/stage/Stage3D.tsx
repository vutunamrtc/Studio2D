import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import {
  evaluateTargetAnimations,
  getThemePack,
  getVisemeAtMs,
  type Character,
  type Emotion,
  type LayoutMode,
  type Pose,
  type Script,
  type Timeline,
  type TimelineShot,
  type Viseme,
} from '../../../../packages/core/index.js';
import { applyCameraRigAtFrame } from './CameraRig.js';
import { StickerActorRig } from './CharacterActor.js';
import { buildProceduralProp, type AnimatedPropHandle } from './PropItem.js';
import { buildVfxLayer, type VfxLayerHandle } from './VfxLayer.js';
import { buildLayoutScene, type LayoutSceneHandle } from '../layouts/LayoutScenes.js';

export interface Stage3DHandle {
  captureFrameDataUrl: (frame: number) => string | null;
  getCanvas: () => HTMLCanvasElement | null;
}

export interface Stage3DProps {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  currentFrame: number;
  themeOverride?: string;
  onWebglStatusChange?: (healthy: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Stage3D = React.forwardRef<Stage3DHandle, Stage3DProps>(function Stage3D(
  { script, characters, timeline, currentFrame, themeOverride, onWebglStatusChange },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    composer: EffectComposer;
    bloomPass: UnrealBloomPass;
    vignettePass: ShaderPass;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    ambientLight: THREE.AmbientLight;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    shotRoot: THREE.Group;
    layoutHandle: LayoutSceneHandle | null;
    propHandles: AnimatedPropHandle[];
    vfxHandle: VfxLayerHandle | null;
    actorMap: Map<string, StickerActorRig>;
    activeShotKey: string;
    isSoftwareGl: boolean;
    maxAniso: number;
    renderAtFrame: (frame: number, forceSync?: boolean) => void;
    requestRender: () => void;
    dispose: () => void;
  } | null>(null);

  const latestPropsRef = useRef({ script, characters, timeline, currentFrame, themeOverride });
  latestPropsRef.current = { script, characters, timeline, currentFrame, themeOverride };

  useImperativeHandle(ref, () => ({
    captureFrameDataUrl(targetFrame: number) {
      const eng = engineRef.current;
      if (!eng) return null;
      eng.renderAtFrame(targetFrame, true);
      try {
        return eng.renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    getCanvas() {
      return engineRef.current?.renderer.domElement ?? null;
    },
  }));

  // Initialize Three.js WebGL2 renderer ONCE in dedicated mount container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.72;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onWebglStatusChange?.(false);
    };
    const handleContextRestored = () => {
      onWebglStatusChange?.(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.14;
    pmrem.dispose();

    const width = Math.max(160, container.clientWidth);
    const height = Math.max(160, container.clientHeight);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 140);
    camera.position.set(0, 2.2, 6.2);

    // 3-Point Studio Lighting Rig (Warm Key + Cool Hemi Fill + Rim)
    const ambientLight = new THREE.AmbientLight('#FFFFFF', 0.36);
    const hemiLight = new THREE.HemisphereLight('#8FA8D6', '#3E2718', 0.72);
    const keyLight = new THREE.DirectionalLight('#FFE4B5', 1.75);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 6.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;

    const rimLight = new THREE.DirectionalLight('#56CFE1', 0.9);
    rimLight.position.set(-4.5, 4.8, -5.2);

    scene.add(ambientLight, hemiLight, keyLight, rimLight);

    const shotRoot = new THREE.Group();
    scene.add(shotRoot);

    // Post-processing pipeline (Selective Bloom + Vignette + ACES Output)
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 1.0, 0.45, 0.98);
    const vignettePass = new ShaderPass(VignetteShader);
    vignettePass.uniforms['offset']!.value = 1.05;
    vignettePass.uniforms['darkness']!.value = 0.45;
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(vignettePass);
    composer.addPass(outputPass);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let renderBusy = false;
    let renderDirty = false;
    let scheduledId = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        scheduledId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          scheduledId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          scheduledId = window.setTimeout(cb, 60);
        }
      };
      scheduledId = window.setTimeout(poll, 5);
    };

    const clearShotAssets = () => {
      const eng = engineRef.current;
      if (!eng) return;
      if (eng.layoutHandle) {
        eng.shotRoot.remove(eng.layoutHandle.group);
        eng.layoutHandle.dispose();
        eng.layoutHandle = null;
      }
      eng.propHandles.forEach((p) => {
        eng.shotRoot.remove(p.group);
        p.dispose();
      });
      eng.propHandles = [];
      if (eng.vfxHandle) {
        eng.shotRoot.remove(eng.vfxHandle.group);
        eng.vfxHandle.dispose();
        eng.vfxHandle = null;
      }
      eng.actorMap.forEach((rig) => {
        eng.shotRoot.remove(rig.group);
        rig.dispose();
      });
      eng.actorMap.clear();
    };

    const rebuildShotScene = (tShot: TimelineShot, themeId: string, chars: Character[]) => {
      const eng = engineRef.current;
      if (!eng) return;
      clearShotAssets();

      const theme = getThemePack(themeId);
      const lo = tShot.lightingOverride;
      const dim = lo?.dimFactor ?? 1;
      const isNightLayout = tShot.layout === 'flyout-world' || tShot.layout === 'power-street';

      scene.background = new THREE.Color(isNightLayout ? '#050811' : '#0b0e14');
      scene.fog = null;

      const lightScale = isNightLayout ? 0.38 : 0.46;
      ambientLight.intensity = (lo?.ambientIntensity ?? theme.lighting.ambient) * dim * lightScale;
      hemiLight.color.set(theme.lighting.hemiSky);
      hemiLight.groundColor.set(theme.lighting.hemiGround);
      hemiLight.intensity = theme.lighting.hemiIntensity * dim * lightScale;
      keyLight.color.set(lo?.keyColor ?? theme.lighting.keyColor);
      keyLight.intensity = (lo?.keyIntensity ?? theme.lighting.keyIntensity) * dim * lightScale;
      rimLight.color.set(theme.lighting.rimColor);
      rimLight.intensity = theme.lighting.rimIntensity * Math.max(0.35, dim) * 0.55;

      bloomPass.strength = 0.18;
      bloomPass.threshold = 1.05;
      vignettePass.uniforms['darkness']!.value = 0.65;

      const layoutHandle = buildLayoutScene(tShot.layout as LayoutMode, theme, maxAniso);
      eng.shotRoot.add(layoutHandle.group);
      eng.layoutHandle = layoutHandle;

      const propHandles = tShot.props.map((prop) => {
        const handle = buildProceduralProp(prop, maxAniso, isSoftwareGl);
        eng.shotRoot.add(handle.group);
        return handle;
      });
      eng.propHandles = propHandles;

      const vfxHandle = buildVfxLayer(tShot.vfx);
      eng.shotRoot.add(vfxHandle.group);
      eng.vfxHandle = vfxHandle;

      const charById = new Map(chars.map((c) => [c.id, c]));
      tShot.actors.forEach((actor) => {
        const charObj = charById.get(actor.characterId);
        if (!charObj) return;
        const rig = new StickerActorRig(charObj, maxAniso, lo?.keyColor ?? theme.lighting.keyColor);
        eng.shotRoot.add(rig.group);
        eng.actorMap.set(actor.id, rig);
      });
    };

    const renderAtFrame = (frame: number, forceSync = false) => {
      const eng = engineRef.current;
      if (!eng) return;
      const { script: sc, characters: chars, timeline: tl, themeOverride: ov } = latestPropsRef.current;
      if (!tl || tl.shots.length === 0) return;

      const clampedFrame = Math.max(0, Math.min(Math.round(frame), tl.totalFrames - 1));
      const ms = Math.round((clampedFrame * 1000) / Math.max(1, tl.fps));
      const tShot =
        tl.shots.find((s) => clampedFrame >= s.startFrame && clampedFrame < s.endFrame) ??
        tl.shots[tl.shots.length - 1]!;

      const activeThemeId = ov || sc.theme || tl.theme || 'science-lab';
      const loKey = tShot.lightingOverride ? JSON.stringify(tShot.lightingOverride) : '';
      const shotKey = `${tShot.id}:${activeThemeId}:${tShot.layout}:${tShot.props.length}:${tShot.vfx.length}:${tShot.animations.length}:${loKey}:${chars.map((c) => c.id + c.style).join(',')}`;
      if (eng.activeShotKey !== shotKey) {
        rebuildShotScene(tShot, activeThemeId, chars);
        eng.activeShotKey = shotKey;
      }

      const localFrame = Math.max(0, clampedFrame - tShot.startFrame);
      const localSec = localFrame / Math.max(1, tl.fps);
      const durationFrames = Math.max(1, tShot.endFrame - tShot.startFrame);

      // 1. Update Camera Rig deterministically
      if (tShot.cameraRig) {
        applyCameraRigAtFrame({
          camera,
          rig: tShot.cameraRig,
          localFrame,
          durationFrames,
          fps: tl.fps,
          aspectRatio: tl.aspectRatio,
          shotSeed: tShot.id,
        });
      }

      // 2. Update Layout, Props (with data-driven keyframes), VFX deterministically
      eng.layoutHandle?.updateAtFrame(localFrame, tl.fps);
      eng.propHandles.forEach((p) => {
        const propOverrides =
          tShot.animations.length > 0
            ? evaluateTargetAnimations(tShot.animations, 'prop', p.id, localSec)
            : undefined;
        p.updateAtFrame(localFrame, tl.fps, propOverrides);
      });
      eng.vfxHandle?.updateAtFrame(localFrame, tl.fps);

      // 3. Update Sticker Actors with Vietnamese/English Visemes, Poses, & Keyframe Animations
      const activeLine = tShot.lines.find((l) => ms >= l.startMs && ms < l.endMs) ?? null;
      tShot.actors.forEach((actor) => {
        const rig = eng.actorMap.get(actor.id);
        if (!rig) return;
        const actorOverrides =
          tShot.animations.length > 0
            ? evaluateTargetAnimations(tShot.animations, 'actor', actor.id, localSec)
            : {};
        const isSpeaking = Boolean(activeLine && activeLine.speaker === actor.characterId);
        let viseme: Viseme = 'REST';
        let mouthOpen = 0;
        if (isSpeaking && activeLine) {
          viseme = getVisemeAtMs(activeLine.words, ms);
          if (activeLine.envelope.length > 0 && activeLine.envelopeWindowMs > 0) {
            const envIdx = Math.min(
              activeLine.envelope.length - 1,
              Math.max(0, Math.floor((ms - activeLine.startMs) / activeLine.envelopeWindowMs)),
            );
            mouthOpen = activeLine.envelope[envIdx] ?? 0.5;
            if (mouthOpen < 0.06 && viseme !== 'M') {
              viseme = 'REST';
            }
          } else {
            mouthOpen = viseme === 'REST' ? 0 : 0.65;
          }
        }
        const emotion = (actorOverrides.emotion ??
          (isSpeaking && activeLine ? activeLine.emotion : actor.emotion)) as Emotion;
        const pose = (actorOverrides.pose ?? actor.pose ?? 'idle') as Pose;
        const lineStartFrame = activeLine ? Math.round((activeLine.startMs * tl.fps) / 1000) : tShot.startFrame;
        const emotionAgeFrames = Math.max(0, clampedFrame - lineStartFrame);

        rig.updateAtFrame({
          position: actorOverrides.position ?? actor.position,
          rotation: actorOverrides.rotation,
          baseScale: actorOverrides.scale ?? actor.scale,
          facing: actor.facing,
          emotion,
          pose,
          opacity: actorOverrides.opacity ?? 1,
          viseme,
          mouthOpen,
          isSpeaking,
          localFrame,
          emotionAgeFrames,
          fps: tl.fps,
          cameraPosition: camera.position,
        });
      });

      if (isSoftwareGl && !forceSync) {
        renderer.render(scene, camera);
      } else if (isSoftwareGl && forceSync) {
        renderer.render(scene, camera);
      } else {
        composer.render();
      }
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      scheduledId = requestAnimationFrame(() => {
        renderDirty = false;
        renderAtFrame(latestPropsRef.current.currentFrame);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    engineRef.current = {
      renderer,
      composer,
      bloomPass,
      vignettePass,
      scene,
      camera,
      ambientLight,
      hemiLight,
      keyLight,
      rimLight,
      shotRoot,
      layoutHandle: null,
      propHandles: [],
      vfxHandle: null,
      actorMap: new Map(),
      activeShotKey: '',
      isSoftwareGl,
      maxAniso,
      renderAtFrame,
      requestRender,
      dispose() {
        cancelAnimationFrame(scheduledId);
        clearTimeout(scheduledId);
        clearShotAssets();
        envTex.dispose();
        composer.dispose();
        renderer.dispose();
      },
    };

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
      engineRef.current?.requestRender();
    });
    ro.observe(container);

    onWebglStatusChange?.(true);
    requestRender();

    return () => {
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Re-render on demand whenever frame, timeline, theme, or script changes
  useEffect(() => {
    engineRef.current?.requestRender();
  }, [script, characters, timeline, currentFrame, themeOverride]);

  return <div ref={mountRef} className="w-full h-full relative overflow-hidden bg-[#090B10]" />;
});
