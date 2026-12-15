import * as THREE from 'three';
import type { EvaluatedTargetOverrides, Prop3D } from '../../../../packages/core/index.js';
import { springValue } from './deterministicMath.js';

export interface AnimatedPropHandle {
  id: string;
  group: THREE.Group;
  updateAtFrame: (localFrame: number, fps: number, overrides?: EvaluatedTargetOverrides) => void;
  dispose: () => void;
}

function createWoodTexture(baseHex: string, grainHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Vẽ thớ gỗ và đường ghép ván tự nhiên
  for (let i = 0; i < 64; i += 1) {
    const y = (i / 64) * 512;
    ctx.strokeStyle = i % 8 === 0 ? 'rgba(15, 10, 5, 0.28)' : grainHex;
    ctx.lineWidth = i % 8 === 0 ? 2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.7) * 3.5);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createCopperCoilTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#D97736' : '#9A4818';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createMonitorScreenTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090F1A';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle oscilloscope grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y < 320; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Luminous waveform
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 24; x <= 488; x += 6) {
    const y = 160 + Math.sin(x * 0.045) * 58 * Math.cos(x * 0.012);
    if (x === 24) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Metric bars
  ctx.fillStyle = '#FFD166';
  ctx.fillRect(36, 254, 140, 14);
  ctx.fillStyle = '#06D6A0';
  ctx.fillRect(194, 254, 92, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function disposeGroup(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
        m.dispose();
      });
    }
  });
}

/**
 * Xây dựng các đạo cụ 3D đa chi tiết (3–12 bộ phận mỗi đạo cụ, pivot tại bottom-center).
 * Hỗ trợ trạng thái động theo frame: emissiveIntensity, spinSpeed, spring rise.
 */
export function buildProceduralProp(prop: Prop3D, maxAniso: number, isSoftwareGl: boolean): AnimatedPropHandle {
  const root = new THREE.Group();
  root.name = `prop-${prop.id}`;
  root.position.set(prop.position[0], prop.position[1], prop.position[2]);
  root.rotation.set(prop.rotation[0], prop.rotation[1], prop.rotation[2]);
  root.scale.setScalar(prop.scale);
  root.visible = prop.visible;

  let spinTarget: THREE.Object3D | null = null;
  let glowMaterial: THREE.MeshStandardMaterial | null = null;
  let dynamicLight: THREE.PointLight | null = null;
  const chartBars: Array<{ mesh: THREE.Mesh; targetHeight: number; delay: number }> = [];

  if (prop.model === 'workbench') {
    const woodTex = createWoodTexture('#7A5236', 'rgba(42, 24, 12, 0.25)', maxAniso);
    const topMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.04 });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#272E3B', roughness: 0.42, metalness: 0.72 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D4A359', roughness: 0.25, metalness: 0.88 });
    const matPad = new THREE.MeshStandardMaterial({ color: '#1B2838', roughness: 0.85, metalness: 0.05 });

    // 1. Mặt bàn gỗ sồi (Primary silhouette)
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 1.15), topMat);
    top.position.y = 0.81;
    top.castShadow = true;
    top.receiveShadow = true;
    root.add(top);

    // 2. Viền bo dưới mặt bàn (Secondary read)
    const apron = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.12, 0.98), frameMat);
    apron.position.y = 0.71;
    apron.castShadow = true;
    root.add(apron);

    // 3. 4 chân bàn kim loại & thanh giằng ngang
    const legGeo = new THREE.BoxGeometry(0.09, 0.76, 0.09);
    for (const lx of [-1.45, 1.45]) {
      for (const lz of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(legGeo, frameMat);
        leg.position.set(lx, 0.38, lz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        root.add(leg);
      }
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 0.06), frameMat);
    bar.position.set(0, 0.22, -0.44);
    root.add(bar);

    // 4. Hai ngăn kéo + tay nắm đồng (Accent detail)
    for (const dx of [-0.85, 0.85]) {
      const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.13, 0.05), topMat);
      drawer.position.set(dx, 0.69, 0.5);
      root.add(drawer);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 10), brassMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(dx, 0.69, 0.54);
      root.add(handle);
    }

    // 5. Tấm lót kỹ thuật trên mặt bàn
    const deskPad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.012, 0.62), matPad);
    deskPad.position.set(0, 0.866, 0.04);
    deskPad.receiveShadow = true;
    root.add(deskPad);
  } else if (prop.model === 'tesla-coil') {
    const slateMat = new THREE.MeshStandardMaterial({ color: '#1E2430', roughness: 0.45, metalness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#E0AC58', roughness: 0.2, metalness: 0.92 });
    const coilTex = createCopperCoilTexture(maxAniso);
    const coilMat = new THREE.MeshStandardMaterial({ map: coilTex, roughness: 0.32, metalness: 0.82 });
    const glowHex = prop.emissiveColor ?? '#67E8F9';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.5, prop.emissiveIntensity),
      roughness: 0.15,
      toneMapped: false,
    });

    // Đế bát giác
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.12, 8), slateMat);
    base.position.y = 0.06;
    base.castShadow = true;
    root.add(base);

    // Lõi cuộn dây đồng thứ cấp
    const secCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.5, 20), coilMat);
    secCoil.position.y = 0.37;
    secCoil.castShadow = true;
    root.add(secCoil);

    // Vòng đồng sơ cấp xoắn quanh chân cuộn dây
    const helixPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i += 1) {
      const a = (i / 28) * Math.PI * 6;
      helixPts.push(new THREE.Vector3(Math.cos(a) * 0.17, 0.15 + (i / 28) * 0.22, Math.sin(a) * 0.17));
    }
    const helixCurve = new THREE.CatmullRomCurve3(helixPts);
    const primaryTube = new THREE.Mesh(new THREE.TubeGeometry(helixCurve, 44, 0.015, 8, false), brassMat);
    root.add(primaryTube);

    // Vòng xuyến phát điện trên đỉnh (Torus top-load)
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.052, 16, 32), brassMat);
    torus.rotation.x = Math.PI / 2;
    torus.position.y = 0.66;
    torus.castShadow = true;
    root.add(torus);

    // Quả cầu plasma lõi phát sáng kích hoạt Selective Bloom
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), glowMaterial);
    crown.position.y = 0.68;
    root.add(crown);

    dynamicLight = new THREE.PointLight(glowHex, 1.8, 3.8, 2);
    dynamicLight.position.set(0, 0.72, 0);
    root.add(dynamicLight);
  } else if (prop.model === 'glow-flask') {
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C9964A', roughness: 0.28, metalness: 0.85 });
    const walnutMat = new THREE.MeshStandardMaterial({ color: '#3E2718', roughness: 0.65, metalness: 0.08 });
    const glowHex = prop.emissiveColor ?? '#FFD166';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.8, prop.emissiveIntensity),
      roughness: 0.1,
      toneMapped: false,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.86,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.92,
      ior: 1.52,
      thickness: 0.4,
      depthWrite: false,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.08, 20), walnutMat);
    base.position.y = 0.04;
    base.castShadow = true;
    root.add(base);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.05, 20), brassMat);
    collar.position.y = 0.1;
    root.add(collar);

    // Bình thủy tinh bằng LatheGeometry
    const flaskProfile = [
      new THREE.Vector2(0.13, 0.12),
      new THREE.Vector2(0.22, 0.24),
      new THREE.Vector2(0.21, 0.4),
      new THREE.Vector2(0.09, 0.54),
      new THREE.Vector2(0.1, 0.64),
    ];
    const glassDome = new THREE.Mesh(new THREE.LatheGeometry(flaskProfile, 24), glassMat);
    glassDome.renderOrder = 3;
    root.add(glassDome);

    // Lõi phát sáng bên trong bình
    const filament = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), glowMaterial);
    filament.position.y = 0.32;
    root.add(filament);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.05, 16), brassMat);
    cap.position.y = 0.66;
    root.add(cap);

    dynamicLight = new THREE.PointLight(glowHex, 2.6, 5.2, 2);
    dynamicLight.position.set(0, 0.36, 0);
    root.add(dynamicLight);
  } else if (prop.model === 'desk-lamp') {
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.48, metalness: 0.72 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#E2B05E', roughness: 0.24, metalness: 0.9 });
    const glowHex = prop.emissiveColor ?? '#FFE082';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(2.2, prop.emissiveIntensity),
      roughness: 0.1,
      toneMapped: false,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.06, 20), ironMat);
    base.position.y = 0.03;
    base.castShadow = true;
    root.add(base);

    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 12), brassMat);
    arm1.position.set(-0.06, 0.26, 0);
    arm1.rotation.z = 0.26;
    arm1.castShadow = true;
    root.add(arm1);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), ironMat);
    joint.position.set(-0.12, 0.49, 0);
    root.add(joint);

    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 12), brassMat);
    arm2.position.set(0.03, 0.61, 0);
    arm2.rotation.z = -0.82;
    root.add(arm2);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.2, 20, 1, true), ironMat);
    shade.material.side = THREE.DoubleSide;
    shade.position.set(0.18, 0.64, 0);
    shade.rotation.z = 0.42;
    shade.castShadow = true;
    root.add(shade);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), glowMaterial);
    bulb.position.set(0.19, 0.59, 0);
    root.add(bulb);

    dynamicLight = new THREE.PointLight(glowHex, 3.0, 6.2, 2);
    dynamicLight.position.set(0.2, 0.52, 0.06);
    root.add(dynamicLight);
  } else if (prop.model === 'copper-spool') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6D452B', roughness: 0.68, metalness: 0.05 });
    const coilTex = createCopperCoilTexture(maxAniso);
    const copperMat = new THREE.MeshStandardMaterial({ map: coilTex, roughness: 0.28, metalness: 0.88 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.3, metalness: 0.85 });

    // Giá đỡ cuộn dây
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.26), woodMat);
    stand.position.y = 0.025;
    stand.castShadow = true;
    root.add(stand);

    for (const sx of [-0.16, 0.16]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.08), steelMat);
      post.position.set(sx, 0.18, 0);
      root.add(post);
    }

    // Phần trục quay deterministic theo frame
    const rotor = new THREE.Group();
    rotor.position.set(0, 0.26, 0);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 24), copperMat);
    drum.rotation.z = Math.PI / 2;
    drum.castShadow = true;
    rotor.add(drum);

    for (const fx of [-0.125, 0.125]) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.025, 24), woodMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.x = fx;
      rotor.add(flange);
    }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 12), steelMat);
    axle.rotation.z = Math.PI / 2;
    rotor.add(axle);

    root.add(rotor);
    spinTarget = rotor;
  } else if (prop.model === 'monitor') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.38, metalness: 0.7 });
    const screenTex = createMonitorScreenTexture(maxAniso);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color('#FFFFFF'),
      emissiveIntensity: 0.9,
      roughness: 0.18,
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.22), bodyMat);
    base.position.y = 0.015;
    root.add(base);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.05), bodyMat);
    neck.position.set(0, 0.14, -0.04);
    root.add(neck);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.045), bodyMat);
    bezel.position.set(0, 0.44, 0);
    bezel.castShadow = true;
    root.add(bezel);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.44), screenMat);
    screen.position.set(0, 0.44, 0.025);
    root.add(screen);
  } else if (prop.model === 'bookshelf') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#4E3423', roughness: 0.68, metalness: 0.06 });
    const backMat = new THREE.MeshStandardMaterial({ color: '#332218', roughness: 0.82, metalness: 0.04 });

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.05, 0.04), backMat);
    back.position.set(0, 1.025, -0.18);
    back.castShadow = true;
    root.add(back);

    for (const sx of [-0.6, 0.6]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.38), woodMat);
      side.position.set(sx, 1.025, 0);
      side.castShadow = true;
      root.add(side);
    }

    const shelfHeights = [0.05, 0.62, 1.18, 1.72, 2.02];
    shelfHeights.forEach((sy) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.36), woodMat);
      shelf.position.set(0, sy, 0);
      shelf.receiveShadow = true;
      root.add(shelf);
    });

    const bookColors = ['#B91C1C', '#1D4ED8', '#047857', '#B45309', '#4338CA', '#334155'];
    for (let row = 0; row < 3; row += 1) {
      const yBase = shelfHeights[row]! + 0.025;
      for (let b = 0; b < 5; b += 1) {
        const h = 0.28 + ((row * 3 + b) % 4) * 0.045;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, h, 0.24),
          new THREE.MeshStandardMaterial({
            color: bookColors[(row * 5 + b) % bookColors.length]!,
            roughness: 0.72,
          }),
        );
        book.position.set(-0.42 + b * 0.16, yBase + h / 2, 0.02);
        if (b === 4) book.rotation.z = -0.18;
        book.castShadow = true;
        root.add(book);
      }
    }
  } else if (prop.model === 'plant') {
    const potMat = new THREE.MeshStandardMaterial({ color: '#B45335', roughness: 0.74, metalness: 0.05 });
    const soilMat = new THREE.MeshStandardMaterial({ color: '#291D16', roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.56, side: THREE.DoubleSide });

    const potProfile = [
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.26, 0.38),
      new THREE.Vector2(0.22, 0.4),
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 20), potMat);
    pot.castShadow = true;
    pot.receiveShadow = true;
    root.add(pot);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 16), soilMat);
    soil.position.y = 0.35;
    root.add(soil);

    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62 + (i % 3) * 0.14, 6), leafMat);
      leaf.position.set(Math.cos(angle) * 0.12, 0.62, Math.sin(angle) * 0.12);
      leaf.rotation.z = Math.cos(angle) * 0.42;
      leaf.rotation.x = Math.sin(angle) * 0.42;
      leaf.castShadow = true;
      root.add(leaf);
    }
  } else if (prop.model === 'battery-pack') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.42, metalness: 0.65 });
    const accentMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.3, metalness: 0.85 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.35, metalness: 0.4 });
    const blueMat = new THREE.MeshStandardMaterial({ color: '#3B82F6', roughness: 0.35, metalness: 0.4 });
    const ledHex = prop.emissiveColor ?? '#06D6A0';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: ledHex,
      emissive: new THREE.Color(ledHex),
      emissiveIntensity: 1.8,
      toneMapped: false,
    });

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.44), bodyMat);
    box.position.y = 0.28;
    box.castShadow = true;
    root.add(box);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.48), accentMat);
    cap.position.y = 0.58;
    root.add(cap);

    const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 14), redMat);
    posTerm.position.set(-0.18, 0.66, 0);
    root.add(posTerm);

    const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 14), blueMat);
    negTerm.position.set(0.18, 0.66, 0);
    root.add(negTerm);

    for (let i = 0; i < 3; i += 1) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.02), glowMaterial);
      bar.position.set(-0.16 + i * 0.16, 0.32, 0.23);
      root.add(bar);
    }
  } else if (prop.model === 'amber-stone') {
    const glowHex = prop.emissiveColor ?? '#FF8C00';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFB703',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.8, prop.emissiveIntensity),
      roughness: 0.16,
      metalness: 0.08,
      toneMapped: false,
    });
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: '#F59E0B',
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.78,
      emissive: new THREE.Color('#D97706'),
      emissiveIntensity: 0.55,
    });
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), glowMaterial);
    core.scale.set(1.15, 0.9, 0.85);
    core.position.y = 0.2;
    root.add(core);
    const facet = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), shellMat);
    facet.scale.set(1.22, 0.95, 0.92);
    facet.position.y = 0.2;
    facet.castShadow = true;
    root.add(facet);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.015, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.65 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    root.add(rim);
    dynamicLight = new THREE.PointLight(glowHex, 3.2, 5.5, 2);
    dynamicLight.position.set(0, 0.28, 0.1);
    root.add(dynamicLight);
  } else if (prop.model === 'sulfur-globe') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6E472B', roughness: 0.64, metalness: 0.06 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.3, metalness: 0.82 });
    const glowHex = prop.emissiveColor ?? '#FACC15';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FDE047',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.2, prop.emissiveIntensity),
      roughness: 0.34,
      metalness: 0.05,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.44), woodMat);
    base.position.y = 0.04;
    base.castShadow = true;
    root.add(base);
    for (const sx of [-0.36, 0.36]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.12), woodMat);
      post.position.set(sx, 0.36, 0);
      post.castShadow = true;
      root.add(post);
    }
    const rotor = new THREE.Group();
    rotor.position.set(0, 0.54, 0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 20), glowMaterial);
    globe.castShadow = true;
    rotor.add(globe);
    // Band strips so rotation is clearly visible
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.282, 0.014, 8, 28),
      new THREE.MeshStandardMaterial({ color: '#CA8A04', roughness: 0.5 }),
    );
    rotor.add(band);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.94, 12), steelMat);
    axle.rotation.z = Math.PI / 2;
    rotor.add(axle);
    const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), steelMat);
    crankArm.position.set(0.46, 0.08, 0);
    rotor.add(crankArm);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.53, 0.17, 0);
    rotor.add(handle);
    root.add(rotor);
    spinTarget = rotor;
    dynamicLight = new THREE.PointLight(glowHex, 2.2, 4.8, 2);
    dynamicLight.position.set(0, 0.62, 0.2);
    root.add(dynamicLight);
  } else if (prop.model === 'leyden-jar') {
    const brassMat = new THREE.MeshStandardMaterial({ color: '#E0AC58', roughness: 0.22, metalness: 0.9 });
    const foilMat = new THREE.MeshStandardMaterial({ color: '#B4B9C2', roughness: 0.28, metalness: 0.85 });
    const corkMat = new THREE.MeshStandardMaterial({ color: '#8B5E3C', roughness: 0.85, metalness: 0.02 });
    const glowHex = prop.emissiveColor ?? '#38BDF8';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(2.2, prop.emissiveIntensity),
      roughness: 0.1,
      toneMapped: false,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.82,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.9,
      ior: 1.5,
      depthWrite: false,
    });
    const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.34, 24), foilMat);
    foil.position.y = 0.17;
    foil.castShadow = true;
    root.add(foil);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.62, 24), glassMat);
    glass.position.y = 0.32;
    glass.renderOrder = 3;
    root.add(glass);
    const plasmaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 18), glowMaterial);
    plasmaCore.position.y = 0.33;
    root.add(plasmaCore);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.08, 18), corkMat);
    cork.position.y = 0.65;
    root.add(cork);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 12), brassMat);
    rod.position.y = 0.78;
    root.add(rod);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), brassMat);
    knob.position.y = 0.96;
    root.add(knob);
    dynamicLight = new THREE.PointLight(glowHex, 3.2, 6.0, 2);
    dynamicLight.position.set(0, 0.56, 0.12);
    root.add(dynamicLight);
  } else if (prop.model === 'voltaic-pile') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.68 });
    const copperMat = new THREE.MeshStandardMaterial({ color: '#D97736', roughness: 0.28, metalness: 0.88 });
    const zincMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.34, metalness: 0.84 });
    const clothMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.9 });
    const glowHex = prop.emissiveColor ?? '#38BDF8';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#E0F2FE',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.8, prop.emissiveIntensity),
      toneMapped: false,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.08, 22), woodMat);
    base.position.y = 0.04;
    base.castShadow = true;
    root.add(base);
    // Stacked copper + cloth + zinc discs
    for (let i = 0; i < 8; i += 1) {
      const y = 0.1 + i * 0.085;
      const cu = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.028, 20), copperMat);
      cu.position.y = y;
      cu.castShadow = true;
      root.add(cu);
      const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.02, 20), clothMat);
      cl.position.y = y + 0.026;
      root.add(cl);
      const zn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.028, 20), zincMat);
      zn.position.y = y + 0.052;
      zn.castShadow = true;
      root.add(zn);
    }
    // 3 vertical brass support rods
    for (let r = 0; r < 3; r += 1) {
      const a = (r / 3) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.84, 8), woodMat);
      rod.position.set(Math.cos(a) * 0.26, 0.46, Math.sin(a) * 0.26);
      root.add(rod);
    }
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 22), woodMat);
    topCap.position.y = 0.86;
    root.add(topCap);
    // Glowing current wire loop
    const wireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.22, 0.12, 0),
      new THREE.Vector3(0.46, 0.28, 0.18),
      new THREE.Vector3(0.42, 0.68, 0.16),
      new THREE.Vector3(0.12, 0.88, 0),
    ]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 24, 0.02, 8, false), glowMaterial);
    root.add(wire);
    dynamicLight = new THREE.PointLight(glowHex, 2.2, 4.4, 2);
    dynamicLight.position.set(0.38, 0.52, 0.2);
    root.add(dynamicLight);
  } else if (prop.model === 'magnet-generator') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6E472B', roughness: 0.65 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.38, metalness: 0.45 });
    const silverMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.26, metalness: 0.86 });
    const coilTex = createCopperCoilTexture(maxAniso);
    const copperMat = new THREE.MeshStandardMaterial({ map: coilTex, roughness: 0.3, metalness: 0.85 });
    const glowHex = prop.emissiveColor ?? '#FDE047';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.4, prop.emissiveIntensity),
      toneMapped: false,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.09, 0.56), woodMat);
    base.position.y = 0.045;
    base.castShadow = true;
    root.add(base);
    // Horseshoe magnet (U-shape)
    const magArch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 14, 24, Math.PI), redMat);
    magArch.position.set(-0.18, 0.44, 0);
    magArch.castShadow = true;
    root.add(magArch);
    for (const mx of [-0.42, 0.06]) {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 0.15), redMat);
      pole.position.set(mx, 0.26, 0);
      pole.castShadow = true;
      root.add(pole);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.08, 0.155), silverMat);
      tip.position.set(mx, 0.12, 0);
      root.add(tip);
    }
    // Spinning copper coil & hand-crank
    const rotor = new THREE.Group();
    rotor.position.set(0.26, 0.4, 0);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 20), copperMat);
    coil.rotation.z = Math.PI / 2;
    coil.castShadow = true;
    rotor.add(coil);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 10, 24), silverMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.x = 0.22;
    rotor.add(wheel);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.3, 0.18, 0);
    rotor.add(handle);
    root.add(rotor);
    spinTarget = rotor;
    const sparkDot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), glowMaterial);
    sparkDot.position.set(0.1, 0.42, 0.14);
    root.add(sparkDot);
    dynamicLight = new THREE.PointLight(glowHex, 1.8, 4.0, 2);
    dynamicLight.position.set(0.1, 0.5, 0.25);
    root.add(dynamicLight);
  } else if (prop.model === 'steam-engine') {
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.46, metalness: 0.78 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D99B38', roughness: 0.22, metalness: 0.9 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.44, metalness: 0.35 });
    const glowHex = prop.emissiveColor ?? '#F97316';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FED7AA',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.8, prop.emissiveIntensity),
      toneMapped: false,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.78), ironMat);
    base.position.y = 0.07;
    base.castShadow = true;
    root.add(base);
    // Horizontal brass boiler
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 24), brassMat);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(-0.18, 0.48, 0);
    boiler.castShadow = true;
    root.add(boiler);
    // Firebox window glow
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.06), glowMaterial);
    firebox.position.set(-0.48, 0.26, 0.24);
    root.add(firebox);
    // Tall smokestack chimney
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.62, 16), ironMat);
    chimney.position.set(-0.44, 0.94, 0);
    chimney.castShadow = true;
    root.add(chimney);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 18), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-0.44, 1.24, 0);
    root.add(rim);
    // Spinning flywheel on the right
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0.45, 0.48, 0.18);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, 28), redMat);
    wheelRim.castShadow = true;
    wheelGroup.add(wheelRim);
    for (let s = 0; s < 6; s += 1) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.032, 0.03), brassMat);
      spoke.rotation.z = (s / 6) * Math.PI;
      wheelGroup.add(spoke);
    }
    root.add(wheelGroup);
    spinTarget = wheelGroup;
    dynamicLight = new THREE.PointLight(glowHex, 2.2, 4.6, 2);
    dynamicLight.position.set(-0.48, 0.35, 0.55);
    root.add(dynamicLight);
  } else if (prop.model === 'power-pole') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#5A3E2B', roughness: 0.8 });
    const insulatorMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.2, metalness: 0.2 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.2, 12), woodMat);
    pole.position.y = 2.1;
    pole.castShadow = true;
    root.add(pole);
    for (const cy of [3.55, 3.92]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.1), woodMat);
      arm.position.set(0, cy, 0);
      arm.castShadow = true;
      root.add(arm);
      for (const ix of [-0.72, -0.28, 0.28, 0.72]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.12, 10), insulatorMat);
        ins.position.set(ix, cy + 0.09, 0);
        root.add(ins);
      }
    }
  } else if (prop.model === 'transformer-box') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.42, metalness: 0.72 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.6 });
    const glowHex = prop.emissiveColor ?? '#F59E0B';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(1.2, prop.emissiveIntensity),
      toneMapped: false,
    });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.86, 20), steelMat);
    drum.position.y = 0.43;
    drum.castShadow = true;
    root.add(drum);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.07, 20), darkMat);
    lid.position.y = 0.88;
    root.add(lid);
    // Cooling fins
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.12), darkMat);
      fin.position.set(Math.cos(a) * 0.34, 0.43, Math.sin(a) * 0.34);
      fin.rotation.y = -a;
      root.add(fin);
    }
    // Ceramic bushings on top
    for (const bx of [-0.14, 0.14]) {
      const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.24, 12), glowMaterial);
      bush.position.set(bx, 1.02, 0);
      root.add(bush);
    }
    dynamicLight = new THREE.PointLight(glowHex, 1.6, 4.2, 2);
    dynamicLight.position.set(0, 1.05, 0.25);
    root.add(dynamicLight);
  } else if (prop.model === 'rug') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 18;
    ctx.strokeRect(20, 20, 472, 344);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, 428, 300);
    // Center diamond ornament
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.moveTo(256, 86);
    ctx.lineTo(392, 192);
    ctx.lineTo(256, 298);
    ctx.lineTo(120, 192);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const rugTex = new THREE.CanvasTexture(canvas);
    rugTex.colorSpace = THREE.SRGBColorSpace;
    rugTex.anisotropy = Math.min(8, maxAniso);
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.024, 2.2),
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }),
    );
    rug.position.y = 0.012;
    rug.receiveShadow = true;
    root.add(rug);
  } else if (prop.model === 'dresser') {
    const woodTex = createWoodTexture('#8C5835', 'rgba(42, 22, 10, 0.26)', maxAniso);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.56, metalness: 0.06 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#E0AC58', roughness: 0.24, metalness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.08, 0.85), woodMat);
    body.position.y = 0.62;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.92), woodMat);
    top.position.y = 1.2;
    top.receiveShadow = true;
    root.add(top);
    for (const dy of [0.32, 0.62, 0.92]) {
      const drawer = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.23, 0.05), woodMat);
      drawer.position.set(0, dy, 0.44);
      root.add(drawer);
      for (const kx of [-0.46, 0.46]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), brassMat);
        knob.position.set(kx, dy, 0.49);
        root.add(knob);
      }
    }
    for (const lx of [-0.94, 0.94]) {
      for (const lz of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), woodMat);
        leg.position.set(lx, 0.07, lz);
        root.add(leg);
      }
    }
  } else if (prop.model === 'wall-clock') {
    const brassMat = new THREE.MeshStandardMaterial({ color: '#B47B38', roughness: 0.32, metalness: 0.75 });
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    const ctx = faceCanvas.getContext('2d')!;
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 8;
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
      ctx.stroke();
    }
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 28), brassMat);
    casing.rotation.x = Math.PI / 2;
    casing.position.y = 0.36;
    root.add(casing);
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 28),
      new THREE.MeshBasicMaterial({ map: faceTex }),
    );
    face.position.set(0, 0.36, 0.045);
    root.add(face);
    const hands = new THREE.Group();
    hands.position.set(0, 0.36, 0.06);
    const minHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.24, 0.01),
      new THREE.MeshBasicMaterial({ color: '#0F172A' }),
    );
    minHand.position.y = 0.09;
    hands.add(minHand);
    root.add(hands);
    spinTarget = hands;
  } else if (prop.model === 'hanging-bulb') {
    const cordMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.7 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D99B38', roughness: 0.28, metalness: 0.88 });
    const glowHex = prop.emissiveColor ?? '#FDE047';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(2.6, prop.emissiveIntensity),
      roughness: 0.08,
      toneMapped: false,
    });
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.3, 8), cordMat);
    cord.position.y = 0.9;
    root.add(cord);
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.12, 14), brassMat);
    socket.position.y = 0.24;
    root.add(socket);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 18), glowMaterial);
    bulb.position.y = 0.1;
    root.add(bulb);
    dynamicLight = new THREE.PointLight(glowHex, 3.8, 8.5, 1.8);
    dynamicLight.position.set(0, 0.05, 0.1);
    root.add(dynamicLight);
  } else if (prop.model === 'pedestal') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.32, metalness: 0.1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#D99B38', roughness: 0.26, metalness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), marbleMat);
    base.position.y = 0.06;
    base.castShadow = true;
    root.add(base);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.86, 16), marbleMat);
    col.position.y = 0.55;
    col.castShadow = true;
    root.add(col);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.84), goldMat);
    top.position.y = 1.03;
    top.receiveShadow = true;
    root.add(top);
  } else if (prop.model === 'picket-fence') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#E5E7EB', roughness: 0.7 });
    for (const ry of [0.24, 0.62]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.05), whiteMat);
      rail.position.set(0, ry, -0.02);
      root.add(rail);
    }
    for (let i = -5; i <= 5; i += 1) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.04), whiteMat);
      slat.position.set(i * 0.28, 0.41, 0);
      slat.castShadow = true;
      root.add(slat);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.14, 4), whiteMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.set(i * 0.28, 0.89, 0);
      root.add(tip);
    }
  } else if (prop.model === 'armchair') {
    const fabricMat = new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.84 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#4B2E1E', roughness: 0.65 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.34, 0.92), fabricMat);
    seat.position.y = 0.32;
    seat.castShadow = true;
    root.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.78, 0.24), fabricMat);
    back.position.set(0, 0.74, -0.34);
    back.castShadow = true;
    root.add(back);
    for (const ax of [-0.48, 0.48]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.88), fabricMat);
      arm.position.set(ax, 0.52, 0);
      root.add(arm);
    }
    for (const lx of [-0.42, 0.42]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.16, 8), woodMat);
        leg.position.set(lx, 0.08, lz);
        root.add(leg);
      }
    }
  } else if (prop.model === 'fridge') {
    const shellMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.26, metalness: 0.22 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.18, metalness: 0.9 });
    const glowHex = prop.emissiveColor ?? '#FEF9C3';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(2.0, prop.emissiveIntensity),
      toneMapped: false,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.05, 0.92), shellMat);
    body.position.y = 1.025;
    body.castShadow = true;
    root.add(body);
    const interior = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.3), glowMaterial);
    interior.position.set(0, 0.82, 0.466);
    root.add(interior);
    // Open refrigerator door swung to the right
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.38, 0.1), shellMat);
    door.position.set(0.95, 0.84, 0.78);
    door.rotation.y = -0.82;
    door.castShadow = true;
    root.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.06), chromeMat);
    handle.position.set(-0.42, 1.72, 0.5);
    root.add(handle);
    dynamicLight = new THREE.PointLight(glowHex, 3.0, 5.5, 2);
    dynamicLight.position.set(0, 1.0, 0.8);
    root.add(dynamicLight);
  } else if (prop.model === 'royal-bed') {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#5A321F', roughness: 0.58 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#D99B38', roughness: 0.25, metalness: 0.85 });
    const quiltMat = new THREE.MeshStandardMaterial({ color: '#9D174D', roughness: 0.86 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.82 });
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 1.65), quiltMat);
    mattress.position.y = 0.42;
    mattress.castShadow = true;
    mattress.receiveShadow = true;
    root.add(mattress);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 1.74), frameMat);
    base.position.y = 0.18;
    root.add(base);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.35, 0.14), frameMat);
    headboard.position.set(0, 0.86, -0.84);
    headboard.castShadow = true;
    root.add(headboard);
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.16), goldMat);
    goldTrim.position.set(0, 1.54, -0.84);
    root.add(goldTrim);
    for (const px of [-0.54, 0.54]) {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.42), pillowMat);
      pillow.position.set(px, 0.72, -0.5);
      root.add(pillow);
    }
  } else if (prop.model === 'table-lamp') {
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D99B38', roughness: 0.25, metalness: 0.88 });
    const glowHex = prop.emissiveColor ?? '#FDE047';
    glowMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color(glowHex),
      emissiveIntensity: Math.max(2.0, prop.emissiveIntensity),
      roughness: 0.4,
      toneMapped: false,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.07, 18), brassMat);
    base.position.y = 0.035;
    root.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.42, 12), brassMat);
    stem.position.y = 0.26;
    root.add(stem);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.34, 20), glowMaterial);
    shade.position.y = 0.56;
    root.add(shade);
    dynamicLight = new THREE.PointLight(glowHex, 3.0, 6.4, 2);
    dynamicLight.position.set(0, 0.55, 0.18);
    root.add(dynamicLight);
  } else {
    // chart-tower (cho infographic-stage)
    const plinthMat = new THREE.MeshStandardMaterial({ color: '#1E2534', roughness: 0.42, metalness: 0.55 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.62), plinthMat);
    plinth.position.y = 0.07;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);

    const specs = [
      { x: -0.48, h: 0.65, color: '#38BDF8', delay: 0 },
      { x: -0.16, h: 1.05, color: '#06D6A0', delay: 4 },
      { x: 0.16, h: 1.45, color: '#F59E0B', delay: 8 },
      { x: 0.48, h: 1.9, color: '#FFD166', delay: 12 },
    ];
    specs.forEach((s) => {
      const mat = new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: new THREE.Color(s.color),
        emissiveIntensity: 0.75,
        roughness: 0.26,
        metalness: 0.35,
      });
      const geom = new THREE.BoxGeometry(0.22, 1, 0.26);
      geom.translate(0, 0.5, 0);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(s.x, 0.14, 0);
      mesh.castShadow = true;
      root.add(mesh);
      chartBars.push({ mesh, targetHeight: s.h, delay: s.delay });
    });
  }

  return {
    id: prop.id,
    group: root,
    updateAtFrame(localFrame: number, fps: number, overrides?: EvaluatedTargetOverrides) {
      if (overrides?.position) {
        root.position.set(overrides.position[0], overrides.position[1], overrides.position[2]);
      } else {
        root.position.set(prop.position[0], prop.position[1], prop.position[2]);
      }
      if (overrides?.rotation) {
        root.rotation.set(overrides.rotation[0], overrides.rotation[1], overrides.rotation[2]);
      } else {
        root.rotation.set(prop.rotation[0], prop.rotation[1], prop.rotation[2]);
      }
      root.scale.setScalar(overrides?.scale ?? prop.scale);

      if (spinTarget && prop.spinSpeed !== 0) {
        if (prop.model === 'steam-engine' || prop.model === 'wall-clock') {
          spinTarget.rotation.z = -(localFrame / fps) * prop.spinSpeed * Math.PI;
        } else {
          spinTarget.rotation.x = (localFrame / fps) * prop.spinSpeed * Math.PI;
        }
      }
      const effectiveEmissive = overrides?.emissiveIntensity ?? prop.emissiveIntensity;
      if (glowMaterial) {
        if (effectiveEmissive > 0) {
          const pulse = 1 + Math.sin((localFrame / fps) * 6.0) * 0.16;
          glowMaterial.emissiveIntensity = effectiveEmissive * pulse;
          if (dynamicLight) {
            dynamicLight.intensity = Math.max(0.4, effectiveEmissive * 1.15) * pulse;
          }
        } else {
          glowMaterial.emissiveIntensity = 0;
          if (dynamicLight) dynamicLight.intensity = 0;
        }
      }
      for (const bar of chartBars) {
        const s = springValue({ frame: Math.max(0, localFrame - bar.delay), fps, stiffness: 140, damping: 14 });
        bar.mesh.scale.y = Math.max(0.05, bar.targetHeight * s);
      }
    },
    dispose() {
      disposeGroup(root);
    },
  };
}
