import * as THREE from 'three';
import type { LayoutMode, ThemePack } from '../../../../packages/core/index.js';
import { seededRandom } from '../stage/deterministicMath.js';

export interface LayoutSceneHandle {
  group: THREE.Group;
  updateAtFrame: (localFrame: number, fps: number) => void;
  dispose: () => void;
}

function createFloorPlankTexture(baseHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 8;
  const plankH = 512 / plankCount;
  for (let i = 0; i < plankCount; i += 1) {
    const y = i * plankH;
    const shade = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 512, plankH);

    // Đường ghép ván gỗ
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, y, 512, 2);

    // Mối nối dọc lệch nhau
    const seamX = ((i * 173 + 90) % 420) + 40;
    ctx.fillRect(seamX, y, 2, plankH);

    // Vân gỗ mịn
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    for (let g = 1; g <= 4; g += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y + (g * plankH) / 5);
      ctx.lineTo(512, y + (g * plankH) / 5 + Math.sin(i + g) * 3);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createWindowGlowTexture(accentHex: string, isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (isNight) {
    grad.addColorStop(0, '#0F1B33');
    grad.addColorStop(0.65, '#1D3557');
    grad.addColorStop(1, accentHex);
  } else {
    grad.addColorStop(0, '#7DD3FC');
    grad.addColorStop(0.7, '#E0F2FE');
    grad.addColorStop(1, '#FEF3C7');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Ánh trăng hoặc mặt trời nhẹ qua kính mờ
  ctx.fillStyle = isNight ? 'rgba(255, 248, 220, 0.78)' : 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(178, 72, 26, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGridFloorTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function disposeGroup(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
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
 * Xây dựng 4 bố cục chuẩn Studio 2.5D (Sprint 3 Task 3.3):
 * - diorama-room: Phòng cắt mặt (cutaway diorama), sàn gỗ, tường có phào chân, cửa sổ phát sáng, thảm.
 * - flyout-world: Phòng thí nghiệm mở rộng ra khu phố mô hình thu nhỏ với cây cối InstancedMesh & sương mù chân trời.
 * - split-compare: Hai bệ trưng bày so sánh A/B với tia ngăn phát sáng giữa màn hình.
 * - infographic-stage: Sân khấu tối giản với lưới sàn tinh tế và vòng dữ liệu 3D quay deterministic.
 */
export function buildLayoutScene(layout: LayoutMode, theme: ThemePack, maxAniso: number): LayoutSceneHandle {
  const group = new THREE.Group();
  group.name = `layout-${layout}`;
  const rotatingRings: THREE.Object3D[] = [];

  const isNight = theme.id !== 'modern-office';

  if (layout === 'diorama-room' || layout === 'flyout-world') {
    const floorTex = createFloorPlankTexture(theme.colors.floor, maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.06,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.colors.wall,
      roughness: 0.84,
      metalness: 0.04,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#2A1D15',
      roughness: 0.58,
      metalness: 0.1,
    });
    const rugMat = new THREE.MeshStandardMaterial({
      color: theme.id === 'modern-office' ? '#334155' : '#3B2838',
      roughness: 0.94,
    });

    // Sàn phòng trung tâm (Diorama platform)
    const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 5.4), floorMat);
    roomFloor.position.set(0, -0.12, 0);
    roomFloor.receiveShadow = true;
    group.add(roomFloor);

    // Thảm dưới bàn làm việc (nâng Y +0.02 chống Z-fighting)
    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.025, 2.3), rugMat);
    rug.position.set(0, 0.014, 0.35);
    rug.receiveShadow = true;
    group.add(rug);

    // Tường sau & tường trái cắt mặt kiểu mô hình Diorama
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 0.22), wallMat);
    backWall.position.set(0, 2.0, -2.6);
    backWall.receiveShadow = true;
    group.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 5.4), wallMat);
    leftWall.position.set(-3.55, 2.0, 0);
    leftWall.receiveShadow = true;
    group.add(leftWall);

    // Phào chân tường (Baseboards)
    const backBase = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.18, 0.06), trimMat);
    backBase.position.set(0, 0.09, -2.47);
    group.add(backBase);

    const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 5.3), trimMat);
    leftBase.position.set(-3.42, 0.09, 0);
    group.add(leftBase);

    // Cửa sổ kính phát sáng trên tường sau + thanh chia ô (mullions)
    const winTex = createWindowGlowTexture(theme.colors.primary, isNight);
    const winPaneMat = new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: new THREE.Color('#FFFFFF'),
      emissiveIntensity: isNight ? 0.72 : 0.95,
      roughness: 0.2,
    });
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.5), winPaneMat);
    winPane.position.set(0.55, 2.35, -2.46);
    group.add(winPane);

    // Khung cửa sổ 4 cạnh + thanh chữ thập
    const frameParts: Array<[number, number, number, number, number, number]> = [
      [1.86, 0.1, 0.1, 0.55, 3.12, -2.44],
      [1.86, 0.12, 0.14, 0.55, 1.58, -2.42],
      [0.1, 1.6, 0.1, -0.34, 2.35, -2.44],
      [0.1, 1.6, 0.1, 1.44, 2.35, -2.44],
      [1.72, 0.05, 0.06, 0.55, 2.35, -2.43],
      [0.05, 1.5, 0.06, 0.55, 2.35, -2.43],
    ];
    frameParts.forEach(([w, h, d, x, y, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      group.add(m);
    });

    // Bảng dụng cụ treo tường (pegboard) bên trái cửa sổ
    const pegMat = new THREE.MeshStandardMaterial({ color: '#293244', roughness: 0.65, metalness: 0.25 });
    const pegboard = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.05), pegMat);
    pegboard.position.set(-1.35, 2.15, -2.46);
    group.add(pegboard);

    // Nếu là flyout-world: mở rộng toàn bộ khu phố & thiên nhiên xung quanh (tránh hộp trơ trọi)
    if (layout === 'flyout-world') {
      const groundMat = new THREE.MeshStandardMaterial({
        color: '#17202B',
        roughness: 0.92,
        metalness: 0.05,
      });
      const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), groundMat);
      outerGround.rotation.x = -Math.PI / 2;
      outerGround.position.y = -0.25;
      outerGround.receiveShadow = true;
      group.add(outerGround);

      // Con đường nhựa chạy ngang trước phòng
      const roadMat = new THREE.MeshStandardMaterial({ color: '#11161F', roughness: 0.88 });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(76, 3.4), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, -0.22, 5.4);
      group.add(road);

      // Vạch kẻ đường vàng
      const stripeMat = new THREE.MeshStandardMaterial({
        color: '#FBBF24',
        emissive: new THREE.Color('#FBBF24'),
        emissiveIntensity: 0.35,
      });
      for (let i = -8; i <= 8; i += 1) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.14), stripeMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(i * 3.2, -0.205, 5.4);
        group.add(dash);
      }

      // Các tòa nhà đa khối xung quanh khu phố (Primary hull + Rooftop + Glowing windows)
      const bldgPositions: Array<[number, number, number, number, number]> = [
        [-8.5, -6.5, 3.4, 5.2, 3.2],
        [-3.2, -8.5, 4.0, 6.8, 3.6],
        [3.8, -8.2, 3.8, 4.6, 3.4],
        [9.2, -5.8, 4.2, 7.4, 3.6],
        [9.6, 0.4, 3.4, 4.4, 3.2],
        [-9.2, 0.6, 3.6, 4.8, 3.4],
        [-7.5, 10.2, 4.4, 5.6, 3.6],
        [1.5, 10.6, 4.2, 4.2, 3.4],
        [8.8, 10.0, 3.8, 6.2, 3.4],
      ];
      const bldgPalette = ['#232C3D', '#1E293B', '#2B3548', '#263042'];
      const winGlowMat = new THREE.MeshStandardMaterial({
        color: '#FFFBEB',
        emissive: new THREE.Color(theme.colors.primary),
        emissiveIntensity: 1.55,
        toneMapped: false,
      });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#141923', roughness: 0.78 });

      bldgPositions.forEach(([bx, bz, bw, bh, bd], idx) => {
        const bMat = new THREE.MeshStandardMaterial({
          color: bldgPalette[idx % bldgPalette.length]!,
          roughness: 0.76,
          metalness: 0.12,
        });
        const hull = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
        hull.position.set(bx, bh / 2 - 0.25, bz);
        hull.castShadow = true;
        hull.receiveShadow = true;
        group.add(hull);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.9, 0.24, bd * 0.9), roofMat);
        roof.position.set(bx, bh - 0.13, bz);
        group.add(roof);

        // Các ô cửa sổ sáng ấm trên mặt tiền
        for (let r = 0; r < Math.floor(bh / 1.4); r += 1) {
          for (let c = -1; c <= 1; c += 2) {
            if (seededRandom(`win-${idx}-${r}-${c}`) > 0.35) {
              const win = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), winGlowMat);
              win.position.set(bx + c * (bw * 0.24), 0.9 + r * 1.25, bz + bd / 2 + 0.02);
              group.add(win);
            }
          }
        }
      });

      // Rừng cây ven đường bằng InstancedMesh (hiệu năng cao + biến thể tỉ lệ & màu sắc)
      const treeCount = 26;
      const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.85, 8);
      trunkGeo.translate(0, 0.425, 0);
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#4B3621', roughness: 0.88 });
      const crownGeo = new THREE.ConeGeometry(0.68, 1.55, 7);
      crownGeo.translate(0, 1.45, 0);
      const crownMat = new THREE.MeshStandardMaterial({ color: '#1F6B48', roughness: 0.72 });

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();

      for (let i = 0; i < treeCount; i += 1) {
        const angle = (i / treeCount) * Math.PI * 2;
        const radius = 11.5 + seededRandom(`tr-r-${i}`) * 7.5;
        const tx = Math.cos(angle) * radius;
        const tz = Math.sin(angle) * radius;
        const sc = 0.85 + seededRandom(`tr-s-${i}`) * 0.35;
        dummy.position.set(tx, -0.25, tz);
        dummy.scale.set(sc, sc, sc);
        dummy.rotation.y = seededRandom(`tr-rot-${i}`) * Math.PI * 2;
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        crowns.setMatrixAt(i, dummy.matrix);

        tint.setHSL(0.4 + seededRandom(`tr-c-${i}`) * 0.06, 0.48, 0.26 + seededRandom(`tr-l-${i}`) * 0.1);
        crowns.setColorAt(i, tint);
      }
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      group.add(trunks, crowns);
    }
  } else if (layout === 'split-compare') {
    const floorMat = new THREE.MeshStandardMaterial({ color: theme.colors.floor, roughness: 0.65, metalness: 0.15 });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.3, 40), floorMat);
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    group.add(floor);

    // Hai bệ trưng bày A / B đối xứng
    const leftPedMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.38, metalness: 0.55 });
    const rightPedMat = new THREE.MeshStandardMaterial({ color: '#29221C', roughness: 0.38, metalness: 0.55 });

    const pedLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.04, 0.82, 24), leftPedMat);
    pedLeft.position.set(-1.45, 0.41, 0.45);
    pedLeft.castShadow = true;
    pedLeft.receiveShadow = true;
    group.add(pedLeft);

    const pedRight = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.04, 0.82, 24), rightPedMat);
    pedRight.position.set(1.45, 0.41, 0.45);
    pedRight.castShadow = true;
    pedRight.receiveShadow = true;
    group.add(pedRight);

    // Tia chia đôi phát sáng ở trung tâm
    const dividerMat = new THREE.MeshStandardMaterial({
      color: theme.colors.accent,
      emissive: new THREE.Color(theme.colors.accent),
      emissiveIntensity: 1.9,
      toneMapped: false,
    });
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.035, 3.2, 0.035), dividerMat);
    divider.position.set(0, 1.6, 0.1);
    group.add(divider);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 7),
      new THREE.MeshStandardMaterial({ color: theme.colors.wall, roughness: 0.85 }),
    );
    backWall.position.set(0, 3.2, -3.1);
    backWall.receiveShadow = true;
    group.add(backWall);
  } else {
    // infographic-stage
    const baseMat = new THREE.MeshStandardMaterial({
      color: theme.colors.floor,
      roughness: 0.45,
      metalness: 0.32,
    });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.0, 0.25, 48), baseMat);
    floor.position.y = -0.125;
    floor.receiveShadow = true;
    group.add(floor);

    // Lưới kỹ thuật trên sàn (polygonOffset tránh Z-fighting)
    const gridTex = createGridFloorTexture(theme.colors.accent, maxAniso);
    const gridMat = new THREE.MeshBasicMaterial({
      map: gridTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const gridPlane = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), gridMat);
    gridPlane.rotation.x = -Math.PI / 2;
    gridPlane.position.y = 0.015;
    group.add(gridPlane);

    // Hai vòng sáng 3D hậu cảnh quay deterministic
    const ringMat = new THREE.MeshStandardMaterial({
      color: theme.colors.primary,
      emissive: new THREE.Color(theme.colors.primary),
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.7,
      toneMapped: false,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.028, 12, 64), ringMat);
    ring1.position.set(0, 1.85, -1.9);
    group.add(ring1);
    rotatingRings.push(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.02, 12, 64),
      new THREE.MeshStandardMaterial({
        color: theme.colors.accent,
        emissive: new THREE.Color(theme.colors.accent),
        emissiveIntensity: 1.1,
        toneMapped: false,
      }),
    );
    ring2.position.set(0, 1.85, -2.15);
    group.add(ring2);
    rotatingRings.push(ring2);
  }

  return {
    group,
    updateAtFrame(localFrame: number, fps: number) {
      const t = localFrame / Math.max(1, fps);
      rotatingRings.forEach((ring, idx) => {
        ring.rotation.z = t * (idx === 0 ? 0.35 : -0.22);
        ring.rotation.y = Math.sin(t * 0.6 + idx) * 0.14;
      });
    },
    dispose() {
      disposeGroup(group);
    },
  };
}
