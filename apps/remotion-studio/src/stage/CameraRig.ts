import * as THREE from 'three';
import type { AspectRatio, CameraRig } from '../../../../packages/core/index.js';
import { clamp, easeInOutCubic, lerp, seededRandom, springValue } from './deterministicMath.js';

const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _mid2 = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _target = new THREE.Vector3();
const _targetTo = new THREE.Vector3();

export function applyCameraRigAtFrame(params: {
  camera: THREE.PerspectiveCamera;
  rig: CameraRig;
  localFrame: number;
  durationFrames: number;
  fps: number;
  aspectRatio: AspectRatio;
  shotSeed: string;
}): void {
  const { camera, rig, localFrame, durationFrames, fps, aspectRatio, shotSeed } = params;
  const progress = clamp(localFrame / Math.max(1, durationFrames - 1), 0, 1);

  _from.set(rig.from[0], rig.from[1], rig.from[2]);
  _to.set(rig.to[0], rig.to[1], rig.to[2]);
  _target.set(rig.target[0], rig.target[1], rig.target[2]);

  const safeYOffset = aspectRatio === '9:16' ? -0.14 : 0;
  _target.y += safeYOffset;

  if (rig.targetTo) {
    _targetTo.set(rig.targetTo[0], rig.targetTo[1] + safeYOffset, rig.targetTo[2]);
    _target.lerp(_targetTo, easeInOutCubic(progress));
  }

  if (rig.preset === 'flyout' || rig.preset === 'crane-out') {
    const t = easeInOutCubic(progress);
    _mid.set(
      lerp(_from.x, _to.x, 0.35) + (rig.preset === 'flyout' ? 0.5 : 0.25),
      lerp(_from.y, _to.y, 0.42) + (rig.preset === 'flyout' ? 0.9 : 0.4),
      lerp(_from.z, _to.z, 0.4) + 0.5,
    );
    _mid2.set(
      lerp(_from.x, _to.x, 0.72) + 0.25,
      lerp(_from.y, _to.y, 0.78) + 0.4,
      lerp(_from.z, _to.z, 0.75),
    );
    const curve = new THREE.CatmullRomCurve3([_from.clone(), _mid.clone(), _mid2.clone(), _to.clone()]);
    curve.getPoint(t, _pos);
    if (!rig.targetTo && rig.preset === 'flyout') {
      _target.y = lerp(_target.y, 0.55, t);
    }
  } else if (
    rig.preset === 'push-in' ||
    rig.preset === 'zoom-in' ||
    rig.preset === 'pull-out' ||
    rig.preset === 'zoom-out' ||
    rig.preset === 'zoom-to-prop' ||
    rig.preset === 'dolly-up'
  ) {
    const eased = easeInOutCubic(progress);
    const entrySpring = springValue({ frame: localFrame, fps, stiffness: 90, damping: 18 });
    const blend = clamp(eased * 0.86 + entrySpring * 0.14, 0, 1);
    _pos.lerpVectors(_from, _to, blend);
  } else if (rig.preset === 'pan-left' || rig.preset === 'pan-right' || rig.preset === 'track-target') {
    const eased = easeInOutCubic(progress);
    _pos.lerpVectors(_from, _to, eased);
    if (!rig.targetTo) {
      _target.x += (_pos.x - _from.x) * 0.25;
    }
  } else {
    const eased = easeInOutCubic(progress);
    _pos.lerpVectors(_from, _to, eased);
  }

  if (rig.preset === 'shake') {
    const stepFrame = Math.floor(localFrame);
    const decay = Math.exp(-progress * 1.1);
    const amp = 0.095 * decay;
    const rx = (seededRandom(`${shotSeed}-shake-x-${stepFrame}`) - 0.5) * 2 * amp;
    const ry = (seededRandom(`${shotSeed}-shake-y-${stepFrame}`) - 0.5) * 2 * amp;
    const rz = (seededRandom(`${shotSeed}-shake-z-${stepFrame}`) - 0.5) * 2 * amp * 0.5;
    _pos.x += rx;
    _pos.y += ry;
    _pos.z += rz;
    _target.x += rx * 0.35;
    _target.y += ry * 0.35;
  }

  const breathe = Math.sin((localFrame / fps) * 1.6) * 0.02;
  _pos.y += breathe;

  camera.fov = rig.fov;
  camera.position.copy(_pos);
  camera.lookAt(_target);
  camera.updateProjectionMatrix();
}
