import * as THREE from 'three';
import type { VfxEvent } from '../../../../packages/core/index.js';
import { seededRandom } from './deterministicMath.js';

export interface VfxLayerHandle {
  group: THREE.Group;
  updateAtFrame: (localFrame: number, fps: number) => void;
  dispose: () => void;
}

const CABLE_PULSE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CABLE_PULSE_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uPulseColor;
  uniform float uIntensity;
  uniform float uBidirectional;
  varying vec2 vUv;

  void main() {
    float dir = uBidirectional > 0.5 ? sin(uTime * 14.0) : 1.0;
    float phase = uBidirectional > 0.5 ? (vUv.x * 8.0 + dir * 2.2) : (vUv.x * 10.0 - uTime * 7.5);
    float wave1 = pow(max(0.0, sin(phase * 3.14159)), 5.0);
    float wave2 = pow(max(0.0, sin((phase + 0.5) * 3.14159)), 10.0);
    float pulse = clamp(wave1 + wave2 * 0.8, 0.0, 1.0);
    vec3 col = mix(uBaseColor, uPulseColor * uIntensity, pulse);
    gl_FragColor = vec4(col, 1.0);
  }
`;

interface SparkRuntime {
  event: VfxEvent;
  mainLine: THREE.Line;
  forkLine: THREE.Line;
  mainGeo: THREE.BufferGeometry;
  forkGeo: THREE.BufferGeometry;
  segments: number;
}

interface CableRuntime {
  event: VfxEvent;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  chevronGroup?: THREE.Group;
}

interface ParticleRuntime {
  event: VfxEvent;
  instanced: THREE.InstancedMesh;
  count: number;
  mode: 'sparks' | 'steam';
}

interface HumRingRuntime {
  event: VfxEvent;
  rings: THREE.Mesh[];
}

interface GlowAuraRuntime {
  event: VfxEvent;
  mesh: THREE.Mesh;
  light: THREE.PointLight;
  isFlash: boolean;
}

const _dummy = new THREE.Object3D();

export function buildVfxLayer(events: ReadonlyArray<VfxEvent>): VfxLayerHandle {
  const group = new THREE.Group();
  group.name = 'vfx-layer';

  const sparks: SparkRuntime[] = [];
  const cables: CableRuntime[] = [];
  const particles: ParticleRuntime[] = [];
  const humRings: HumRingRuntime[] = [];
  const auras: GlowAuraRuntime[] = [];

  for (const ev of events) {
    if (ev.type === 'electric-spark') {
      const segments = 14;
      const mainGeo = new THREE.BufferGeometry();
      mainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segments + 1) * 3), 3));

      const forkGeo = new THREE.BufferGeometry();
      forkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(7 * 3), 3));

      const hdrColor = new THREE.Color(ev.color).multiplyScalar(ev.intensity);
      const mainMat = new THREE.LineBasicMaterial({
        color: hdrColor,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const forkMat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#E0F2FE').multiplyScalar(ev.intensity * 0.85),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });

      const mainLine = new THREE.Line(mainGeo, mainMat);
      const forkLine = new THREE.Line(forkGeo, forkMat);
      mainLine.frustumCulled = false;
      forkLine.frustumCulled = false;
      group.add(mainLine, forkLine);
      sparks.push({ event: ev, mainLine, forkLine, mainGeo, forkGeo, segments });
    } else if (ev.type === 'cable-pulse' || ev.type === 'ac-wave' || ev.type === 'wire-glow') {
      const p0 = new THREE.Vector3(ev.from[0], ev.from[1], ev.from[2]);
      const p3 = new THREE.Vector3(ev.to[0], ev.to[1], ev.to[2]);
      const sag = ev.type === 'ac-wave' ? -0.45 : ev.type === 'wire-glow' ? 0.18 : -0.12;
      const mid1 = p0.clone().lerp(p3, 0.33);
      mid1.y += sag;
      mid1.z += 0.12;
      const mid2 = p0.clone().lerp(p3, 0.67);
      mid2.y += sag;
      mid2.z += 0.08;

      const curve = new THREE.CatmullRomCurve3([p0, mid1, mid2, p3]);
      const radius = ev.type === 'ac-wave' ? 0.036 : 0.024;
      const tubeGeo = new THREE.TubeGeometry(curve, 44, radius, 8, false);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBaseColor: { value: new THREE.Color(ev.type === 'wire-glow' ? '#D97706' : '#1E293B') },
          uPulseColor: { value: new THREE.Color(ev.color) },
          uIntensity: { value: ev.intensity },
          uBidirectional: { value: ev.type === 'ac-wave' ? 1.0 : 0.0 },
        },
        vertexShader: CABLE_PULSE_VERTEX,
        fragmentShader: CABLE_PULSE_FRAGMENT,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(tubeGeo, mat);
      group.add(mesh);

      let chevronGroup: THREE.Group | undefined;
      if (ev.type === 'ac-wave') {
        chevronGroup = new THREE.Group();
        const chevMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color('#FFF3B0').multiplyScalar(2.4),
          toneMapped: false,
        });
        for (let c = 0; c < 3; c += 1) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), chevMat);
          cone.rotation.z = -Math.PI / 2;
          cone.position.set(-0.35 + c * 0.35, 0, 0);
          chevronGroup.add(cone);
        }
        chevronGroup.position.copy(curve.getPoint(0.5));
        group.add(chevronGroup);
      }

      cables.push({ event: ev, mesh, material: mat, chevronGroup });
    } else if (ev.type === 'particles' || ev.type === 'steam-puff') {
      const isSteam = ev.type === 'steam-puff';
      const count = isSteam ? 14 : 28;
      const geo = isSteam ? new THREE.SphereGeometry(0.11, 10, 10) : new THREE.OctahedronGeometry(0.032, 0);
      const mat = isSteam
        ? new THREE.MeshStandardMaterial({
            color: ev.color,
            roughness: 0.95,
            transparent: true,
            opacity: 0.55,
          })
        : new THREE.MeshBasicMaterial({
            color: new THREE.Color(ev.color).multiplyScalar(ev.intensity),
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.9,
            toneMapped: false,
          });
      const instanced = new THREE.InstancedMesh(geo, mat, count);
      instanced.frustumCulled = false;
      group.add(instanced);
      particles.push({ event: ev, instanced, count, mode: isSteam ? 'steam' : 'sparks' });
    } else if (ev.type === 'hum-rings') {
      const rings: THREE.Mesh[] = [];
      for (let r = 0; r < 4; r += 1) {
        const ringGeo = new THREE.TorusGeometry(0.45 + r * 0.28, 0.022, 8, 36);
        const ringMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(ev.color).multiplyScalar(1.8),
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(ev.from[0], ev.from[1], ev.from[2]);
        group.add(ring);
        rings.push(ring);
      }
      humRings.push({ event: ev, rings });
    } else if (ev.type === 'glow-aura' || ev.type === 'shock-flash') {
      const isFlash = ev.type === 'shock-flash';
      const sphereGeo = new THREE.SphereGeometry(isFlash ? 1.2 : 0.42, 16, 16);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(ev.color).multiplyScalar(ev.intensity * 0.65),
        transparent: true,
        opacity: isFlash ? 0.45 : 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.position.set(ev.from[0], ev.from[1], ev.from[2]);
      const light = new THREE.PointLight(ev.color, ev.intensity * 1.4, isFlash ? 10 : 6.5, 2);
      light.position.set(ev.from[0], ev.from[1], ev.from[2]);
      group.add(mesh, light);
      auras.push({ event: ev, mesh, light, isFlash });
    }
  }

  return {
    group,
    updateAtFrame(localFrame: number, fps: number) {
      const tSec = localFrame / Math.max(1, fps);

      for (const sp of sparks) {
        const active = localFrame >= sp.event.startFrame && localFrame <= sp.event.endFrame;
        sp.mainLine.visible = active;
        sp.forkLine.visible = active;
        if (!active) continue;

        const step = Math.floor(localFrame / 2);
        const posAttr = sp.mainGeo.getAttribute('position') as THREE.BufferAttribute;
        const [fx, fy, fz] = sp.event.from;
        const [tx, ty, tz] = sp.event.to;

        let forkOriginX = 0;
        let forkOriginY = 0;
        let forkOriginZ = 0;

        for (let i = 0; i <= sp.segments; i += 1) {
          const u = i / sp.segments;
          const env = Math.sin(u * Math.PI);
          const jx = (seededRandom(`${sp.event.id}-x-${step}-${i}`) - 0.5) * 0.34 * env;
          const jy = (seededRandom(`${sp.event.id}-y-${step}-${i}`) - 0.5) * 0.42 * env + env * 0.2;
          const jz = (seededRandom(`${sp.event.id}-z-${step}-${i}`) - 0.5) * 0.24 * env;
          const px = fx + (tx - fx) * u + jx;
          const py = fy + (ty - fy) * u + jy;
          const pz = fz + (tz - fz) * u + jz;
          posAttr.setXYZ(i, px, py, pz);
          if (i === Math.floor(sp.segments * 0.45)) {
            forkOriginX = px;
            forkOriginY = py;
            forkOriginZ = pz;
          }
        }
        posAttr.needsUpdate = true;

        const forkAttr = sp.forkGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let j = 0; j < 7; j += 1) {
          const u = j / 6;
          const jx = (seededRandom(`${sp.event.id}-fx-${step}-${j}`) - 0.5) * 0.26 * u;
          const jy = u * 0.42 + (seededRandom(`${sp.event.id}-fy-${step}-${j}`) - 0.5) * 0.2;
          const jz = (seededRandom(`${sp.event.id}-fz-${step}-${j}`) - 0.5) * 0.24 * u;
          forkAttr.setXYZ(j, forkOriginX + jx, forkOriginY + jy, forkOriginZ + jz);
        }
        forkAttr.needsUpdate = true;
      }

      for (const cb of cables) {
        const active = localFrame >= cb.event.startFrame && localFrame <= cb.event.endFrame;
        cb.mesh.visible = active;
        if (cb.chevronGroup) {
          cb.chevronGroup.visible = active;
          if (active) {
            const swing = Math.sin(tSec * 14);
            cb.chevronGroup.position.x = (cb.event.from[0] + cb.event.to[0]) * 0.5 + swing * 0.65;
            cb.chevronGroup.scale.x = swing >= 0 ? 1 : -1;
          }
        }
        if (active) {
          cb.material.uniforms.uTime!.value = tSec;
        }
      }

      for (const pt of particles) {
        const active = localFrame >= pt.event.startFrame && localFrame <= pt.event.endFrame;
        pt.instanced.visible = active;
        if (!active) continue;

        const relSec = Math.max(0, (localFrame - pt.event.startFrame) / Math.max(1, fps));
        if (pt.mode === 'steam') {
          for (let i = 0; i < pt.count; i += 1) {
            const phase = seededRandom(`${pt.event.id}-st-${i}`) * 1.6;
            const life = (relSec + phase) % 1.6;
            const u = life / 1.6;
            const sway = Math.sin(life * 4 + i) * 0.14;
            const x = pt.event.from[0] + sway;
            const y = pt.event.from[1] + u * Math.max(0.6, pt.event.to[1] - pt.event.from[1]);
            const z = pt.event.from[2] + Math.cos(life * 3 + i) * 0.1;
            const sc = (0.45 + u * 1.15) * (1 - u * 0.55);
            _dummy.position.set(x, y, z);
            _dummy.scale.setScalar(Math.max(0.02, sc));
            _dummy.rotation.set(0, 0, 0);
            _dummy.updateMatrix();
            pt.instanced.setMatrixAt(i, _dummy.matrix);
          }
        } else {
          const cx = (pt.event.from[0] + pt.event.to[0]) * 0.5;
          const cy = (pt.event.from[1] + pt.event.to[1]) * 0.5;
          const cz = (pt.event.from[2] + pt.event.to[2]) * 0.5;
          for (let i = 0; i < pt.count; i += 1) {
            const phase = seededRandom(`${pt.event.id}-ph-${i}`) * 1.4;
            const life = (relSec + phase) % 1.4;
            const normLife = life / 1.4;
            const angle = seededRandom(`${pt.event.id}-ang-${i}`) * Math.PI * 2;
            const speed = 0.65 + seededRandom(`${pt.event.id}-spd-${i}`) * 1.15;
            const vy0 = 1.4 + seededRandom(`${pt.event.id}-vy-${i}`) * 1.3;
            const x = cx + Math.cos(angle) * speed * life;
            const y = cy + vy0 * life - 0.5 * 3.4 * life * life;
            const z = cz + Math.sin(angle) * speed * life;
            const sc = Math.max(0.01, (1 - normLife) * 1.15);
            _dummy.position.set(x, Math.max(0.1, y), z);
            _dummy.scale.setScalar(sc);
            _dummy.rotation.set(life * 5, life * 4, 0);
            _dummy.updateMatrix();
            pt.instanced.setMatrixAt(i, _dummy.matrix);
          }
        }
        pt.instanced.instanceMatrix.needsUpdate = true;
      }

      for (const hr of humRings) {
        const active = localFrame >= hr.event.startFrame && localFrame <= hr.event.endFrame;
        hr.rings.forEach((ring, idx) => {
          ring.visible = active;
          if (!active) return;
          const cycle = (tSec * 2.2 + idx * 0.25) % 1;
          const sc = 0.55 + cycle * 1.5;
          ring.scale.setScalar(sc);
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - cycle) * 0.72;
        });
      }

      for (const au of auras) {
        const active = localFrame >= au.event.startFrame && localFrame <= au.event.endFrame;
        au.mesh.visible = active;
        au.light.visible = active;
        if (!active) continue;
        const pulse = au.isFlash
          ? 1 + Math.abs(Math.sin(tSec * 28)) * 0.9
          : 1 + Math.sin(tSec * 7.5) * 0.18;
        au.mesh.scale.setScalar(pulse);
        au.light.intensity = au.event.intensity * 1.4 * pulse;
      }
    },
    dispose() {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
    },
  };
}
