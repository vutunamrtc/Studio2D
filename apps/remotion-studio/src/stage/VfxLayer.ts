import * as THREE from 'three';
import type { VfxEvent } from '../../../../packages/core/index.js';
import { seededRandom } from './deterministicMath.js';

export interface VfxLayerHandle {
  group: THREE.Group;
  updateAtFrame: (localFrame: number, fps: number) => void;
  dispose: () => void;
}

/**
 * Custom GLSL UV-Scrolling Shader cho `cable-pulse` (Sprint 5 Task 5.2):
 * Luồng năng lượng phát sáng chạy dọc dây cáp theo uTime = frame / fps.
 */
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
  varying vec2 vUv;

  void main() {
    float wave1 = pow(max(0.0, sin((vUv.x * 10.0 - uTime * 7.5) * 3.14159)), 6.0);
    float wave2 = pow(max(0.0, sin((vUv.x * 10.0 - uTime * 7.5 + 0.5) * 3.14159)), 12.0);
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
}

interface ParticleRuntime {
  event: VfxEvent;
  instanced: THREE.InstancedMesh;
  count: number;
}

const _dummy = new THREE.Object3D();

/**
 * <VfxLayer /> 100% deterministic theo số frame (Sprint 5 Task 5.2):
 * - electric-spark: Tia điện 3D gấp khúc đổi hình mỗi 2 frame, HDR emissive kích hoạt Selective Bloom.
 * - cable-pulse: Đường cong TubeGeometry với Shader cuộn UV truyền xung năng lượng dọc dây.
 * - particles: Hạt tia lửa quỹ đạo parabol tính thuần theo (localFrame - startFrame).
 */
export function buildVfxLayer(events: ReadonlyArray<VfxEvent>): VfxLayerHandle {
  const group = new THREE.Group();
  group.name = 'vfx-layer';

  const sparks: SparkRuntime[] = [];
  const cables: CableRuntime[] = [];
  const particles: ParticleRuntime[] = [];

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
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });

      const mainLine = new THREE.Line(mainGeo, mainMat);
      const forkLine = new THREE.Line(forkGeo, forkMat);
      mainLine.frustumCulled = false;
      forkLine.frustumCulled = false;
      group.add(mainLine, forkLine);
      sparks.push({ event: ev, mainLine, forkLine, mainGeo, forkGeo, segments });
    } else if (ev.type === 'cable-pulse') {
      const p0 = new THREE.Vector3(ev.from[0], Math.max(0.89, ev.from[1] - 0.45), ev.from[2]);
      const p3 = new THREE.Vector3(ev.to[0], Math.max(0.89, ev.to[1] - 0.45), ev.to[2]);
      const mid1 = p0.clone().lerp(p3, 0.33);
      mid1.y = 0.88;
      mid1.z += 0.24;
      const mid2 = p0.clone().lerp(p3, 0.67);
      mid2.y = 0.88;
      mid2.z += 0.16;

      const curve = new THREE.CatmullRomCurve3([p0, mid1, mid2, p3]);
      const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.022, 8, false);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBaseColor: { value: new THREE.Color('#1E293B') },
          uPulseColor: { value: new THREE.Color(ev.color) },
          uIntensity: { value: ev.intensity },
        },
        vertexShader: CABLE_PULSE_VERTEX,
        fragmentShader: CABLE_PULSE_FRAGMENT,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(tubeGeo, mat);
      group.add(mesh);
      cables.push({ event: ev, mesh, material: mat });
    } else if (ev.type === 'particles') {
      const count = 28;
      const geo = new THREE.OctahedronGeometry(0.032, 0);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(ev.color).multiplyScalar(ev.intensity),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
      });
      const instanced = new THREE.InstancedMesh(geo, mat, count);
      instanced.frustumCulled = false;
      group.add(instanced);
      particles.push({ event: ev, instanced, count });
    }
  }

  return {
    group,
    updateAtFrame(localFrame: number, fps: number) {
      const tSec = localFrame / Math.max(1, fps);

      // 1. Electric Spark (step every 2 frames deterministically)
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
          const jy = (seededRandom(`${sp.event.id}-y-${step}-${i}`) - 0.5) * 0.42 * env + env * 0.22;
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
          const jy = u * 0.46 + (seededRandom(`${sp.event.id}-fy-${step}-${j}`) - 0.5) * 0.2;
          const jz = (seededRandom(`${sp.event.id}-fz-${step}-${j}`) - 0.5) * 0.24 * u;
          forkAttr.setXYZ(j, forkOriginX + jx, forkOriginY + jy, forkOriginZ + jz);
        }
        forkAttr.needsUpdate = true;
      }

      // 2. Cable Pulse UV Scroll
      for (const cb of cables) {
        const active = localFrame >= cb.event.startFrame && localFrame <= cb.event.endFrame;
        cb.mesh.visible = active;
        if (active) {
          cb.material.uniforms.uTime!.value = tSec;
        }
      }

      // 3. Deterministic Parabolic Particles
      for (const pt of particles) {
        const active = localFrame >= pt.event.startFrame && localFrame <= pt.event.endFrame;
        pt.instanced.visible = active;
        if (!active) continue;

        const cx = (pt.event.from[0] + pt.event.to[0]) * 0.5;
        const cy = (pt.event.from[1] + pt.event.to[1]) * 0.5;
        const cz = (pt.event.from[2] + pt.event.to[2]) * 0.5;
        const relSec = Math.max(0, (localFrame - pt.event.startFrame) / Math.max(1, fps));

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

          _dummy.position.set(x, Math.max(0.88, y), z);
          _dummy.scale.setScalar(sc);
          _dummy.rotation.set(life * 5, life * 4, 0);
          _dummy.updateMatrix();
          pt.instanced.setMatrixAt(i, _dummy.matrix);
        }
        pt.instanced.instanceMatrix.needsUpdate = true;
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
