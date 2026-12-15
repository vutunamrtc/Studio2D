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
    const shade = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.075)';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 512, plankH);

    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.fillRect(0, y, 512, 2);

    const seamX = ((i * 173 + 90) % 420) + 40;
    ctx.fillRect(seamX, y, 2, plankH);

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

function createStripedWallpaperTexture(baseHex: string, stripeHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = stripeHex;
  for (let x = 0; x < 256; x += 24) {
    ctx.fillRect(x, 0, 10, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createCheckerFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const step = 64;
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#D4A34F' : '#8C5824';
      ctx.fillRect(x * step, y * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createTileWallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#536A73';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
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
    grad.addColorStop(0, '#0D1E42');
    grad.addColorStop(0.65, '#1D3B72');
    grad.addColorStop(1, accentHex);
  } else {
    grad.addColorStop(0, '#7DD3FC');
    grad.addColorStop(0.7, '#E0F2FE');
    grad.addColorStop(1, '#FEF3C7');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = isNight ? 'rgba(255, 251, 235, 0.92)' : 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(178, 74, 28, 0, Math.PI * 2);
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

function addCurtainedWindow(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  isNight: boolean,
  accentHex: string,
): void {
  const trimMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.5 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.85 });
  const winTex = createWindowGlowTexture(accentHex, isNight);
  const winPaneMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissiveMap: winTex,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: isNight ? 0.85 : 1.0,
    roughness: 0.2,
  });

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 1.48), winPaneMat);
  pane.position.set(x, y, z);
  group.add(pane);

  const frameParts: Array<[number, number, number, number, number, number]> = [
    [1.78, 0.09, 0.1, x, y + 0.76, z + 0.02],
    [1.86, 0.11, 0.14, x, y - 0.76, z + 0.04],
    [0.09, 1.56, 0.1, x - 0.85, y, z + 0.02],
    [0.09, 1.56, 0.1, x + 0.85, y, z + 0.02],
    [1.64, 0.05, 0.06, x, y, z + 0.03],
    [0.05, 1.48, 0.06, x, y, z + 0.03],
  ];
  frameParts.forEach(([w, h, d, fx, fy, fz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    m.position.set(fx, fy, fz);
    group.add(m);
  });

  // Left & Right Blue Curtains
  for (const dir of [-1, 1]) {
    const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.72, 10), curtainMat);
    curtain.position.set(x + dir * 0.94, y - 0.04, z + 0.1);
    curtain.castShadow = true;
    group.add(curtain);
  }
}

export function buildLayoutScene(layout: LayoutMode, theme: ThemePack, maxAniso: number): LayoutSceneHandle {
  const group = new THREE.Group();
  group.name = `layout-${layout}`;
  const rotatingRings: THREE.Object3D[] = [];
  const isNight = theme.id !== 'modern-office';

  if (layout === 'diorama-room' || layout === 'flyout-world' || layout === 'dresser-closeup') {
    const floorTex = createFloorPlankTexture(theme.colors.floor, maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.68, metalness: 0.05 });

    const wallTex = createStripedWallpaperTexture(
      theme.id === 'warm-diorama' ? '#4C5B6E' : theme.colors.wall,
      theme.id === 'warm-diorama' ? '#5E7087' : '#263044',
      maxAniso,
    );
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.03 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#3E2718', roughness: 0.56, metalness: 0.08 });

    const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 5.4), floorMat);
    roomFloor.position.set(0, -0.12, 0);
    roomFloor.receiveShadow = true;
    group.add(roomFloor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 0.22), wallMat);
    backWall.position.set(0, 2.08, -2.6);
    backWall.receiveShadow = true;
    group.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 5.4), wallMat);
    leftWall.position.set(-3.55, 2.08, 0);
    leftWall.receiveShadow = true;
    group.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 5.4), wallMat);
    rightWall.position.set(3.55, 2.08, 0);
    rightWall.receiveShadow = true;
    group.add(rightWall);

    const backBase = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.18, 0.06), trimMat);
    backBase.position.set(0, 0.09, -2.47);
    group.add(backBase);

    addCurtainedWindow(
      group,
      layout === 'dresser-closeup' ? 0.45 : -1.05,
      2.32,
      -2.46,
      isNight,
      theme.colors.accent,
    );

    if (layout === 'flyout-world') {
      // Village ground + cobblestone avenue + two neat rows of pitched-roof houses + wooden utility poles!
      const grassMat = new THREE.MeshStandardMaterial({ color: '#13281E', roughness: 0.94 });
      const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), grassMat);
      outerGround.rotation.x = -Math.PI / 2;
      outerGround.position.y = -0.26;
      outerGround.receiveShadow = true;
      group.add(outerGround);

      // Cobblestone center road heading back into the dark village
      const roadMat = new THREE.MeshStandardMaterial({ color: '#272E3A', roughness: 0.9 });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 68), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, -0.23, -18);
      group.add(road);

      const houseRoofPalette = ['#C2410C', '#B91C1C', '#1D4ED8', '#0F766E'];
      const houseWallPalette = ['#F3E5D0', '#E2D4C0', '#CBD5E1', '#E7D8C9'];
      const litWinMat = new THREE.MeshStandardMaterial({
        color: '#FFFBEB',
        emissive: new THREE.Color('#FFD166'),
        emissiveIntensity: 2.2,
        toneMapped: false,
      });
      const darkWinMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
      const poleMat = new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.85 });

      for (let row = 0; row < 6; row += 1) {
        const z = -6.5 - row * 4.4;
        const isLit = row < 3;
        for (const side of [-1, 1]) {
          const hx = side * 4.9;
          const hWall = new THREE.Mesh(
            new THREE.BoxGeometry(3.1, 2.5, 2.8),
            new THREE.MeshStandardMaterial({
              color: houseWallPalette[(row + (side > 0 ? 1 : 0)) % houseWallPalette.length]!,
              roughness: 0.82,
            }),
          );
          hWall.position.set(hx, 1.0, z);
          hWall.castShadow = true;
          hWall.receiveShadow = true;
          group.add(hWall);

          // Pitched triangular prism roof
          const roof = new THREE.Mesh(
            new THREE.ConeGeometry(2.5, 1.55, 4),
            new THREE.MeshStandardMaterial({
              color: houseRoofPalette[(row + (side > 0 ? 2 : 0)) % houseRoofPalette.length]!,
              roughness: 0.72,
            }),
          );
          roof.rotation.y = Math.PI / 4;
          roof.position.set(hx, 3.0, z);
          group.add(roof);

          // Glowing or dark windows facing road & camera
          for (const wx of [-0.65, 0.65]) {
            const win = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), isLit ? litWinMat : darkWinMat);
            win.position.set(hx + wx, 1.15, z + 1.42);
            group.add(win);
          }
        }

        // Utility pole along right side of cobblestone road
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 8), poleMat);
        pole.position.set(2.3, 1.65, z + 1.2);
        group.add(pole);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), poleMat);
        cross.position.set(2.3, 3.25, z + 1.2);
        group.add(cross);
      }

      // Moon in night sky
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 20, 20),
        new THREE.MeshBasicMaterial({ color: '#FFFBEB', toneMapped: false }),
      );
      moon.position.set(-6.5, 12.5, -34);
      group.add(moon);
    }
  } else if (layout === 'palace-hall') {
    const floorTex = createCheckerFloorTexture(maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.12 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 10), floorMat);
    floor.position.set(1.5, -0.125, 0);
    floor.receiveShadow = true;
    group.add(floor);

    // Scarlet Royal Red Carpet with Gold Trim
    const carpetMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.35, metalness: 0.72 });
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(14, 0.025, 2.6), carpetMat);
    carpet.position.set(1.5, 0.015, 0.2);
    carpet.receiveShadow = true;
    group.add(carpet);
    for (const tz of [-1.05, 1.45]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(14, 0.028, 0.14), goldMat);
      trim.position.set(1.5, 0.018, tz);
      group.add(trim);
    }

    // Crimson Palace Back Wall + Tall Blue Arched Windows + Wall Sconces
    const crimsonWall = new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.75 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 0.25), crimsonWall);
    backWall.position.set(1.5, 3.0, -2.8);
    backWall.receiveShadow = true;
    group.add(backWall);

    const windowMat = new THREE.MeshStandardMaterial({
      color: '#1D4ED8',
      emissive: new THREE.Color('#1E3A8A'),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color('#FFD166'),
      emissiveIntensity: 2.6,
      toneMapped: false,
    });

    for (const wx of [-2.4, 1.2, 4.8]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.4), windowMat);
      win.position.set(wx, 2.2, -2.65);
      group.add(win);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 3.58, 0.06), goldMat);
      frame.position.set(wx, 2.2, -2.69);
      group.add(frame);

      // Wall sconce candles beside window
      const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), glowMat);
      sconce.position.set(wx + 1.35, 2.9, -2.55);
      group.add(sconce);
    }

    // Golden Chandelier Overhead
    const chandRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 10, 28), goldMat);
    chandRing.rotation.x = Math.PI / 2;
    chandRing.position.set(1.2, 3.9, -0.3);
    group.add(chandRing);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), glowMat);
      bulb.position.set(1.2 + Math.cos(a) * 0.9, 4.02, -0.3 + Math.sin(a) * 0.9);
      group.add(bulb);
    }
  } else if (layout === 'power-street') {
    // Deep moonlit night street with glowing full moon & illuminated cottages
    const groundMat = new THREE.MeshStandardMaterial({ color: '#14241C', roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    group.add(ground);

    const cobble = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 48),
      new THREE.MeshStandardMaterial({ color: '#272F3D', roughness: 0.88 }),
    );
    cobble.rotation.x = -Math.PI / 2;
    cobble.position.set(0.8, 0.01, -8);
    group.add(cobble);

    // Big bright full moon
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 24, 24),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }),
    );
    moon.position.set(-0.2, 5.2, -14);
    group.add(moon);

    const moonLight = new THREE.DirectionalLight('#93C5FD', 0.9);
    moonLight.position.set(-2, 8, -10);
    group.add(moonLight);

    // Background illuminated village houses
    const litWinMat = new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: new THREE.Color('#FFD166'),
      emissiveIntensity: 2.6,
      toneMapped: false,
    });
    const houses: Array<[number, number, string]> = [
      [-2.8, -3.5, '#C2410C'],
      [2.5, -3.2, '#DC2626'],
      [-3.1, -8.2, '#1D4ED8'],
      [3.0, -8.5, '#B45309'],
    ];
    houses.forEach(([hx, hz, roofHex]) => {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 2.3, 2.4),
        new THREE.MeshStandardMaterial({ color: '#E7D8C9', roughness: 0.82 }),
      );
      body.position.set(hx, 1.15, hz);
      group.add(body);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 1.4, 4),
        new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72 }),
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.set(hx, 2.95, hz);
      group.add(roof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.75), litWinMat);
      win.position.set(hx, 1.2, hz + 1.22);
      group.add(win);
    });
  } else if (layout === 'royal-bedroom' || layout === 'living-room' || layout === 'kitchen-room') {
    const floorTex = createFloorPlankTexture('#6B3E1D', maxAniso);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.24, 6),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65 }),
    );
    floor.position.set(0, -0.12, 0);
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat =
      layout === 'kitchen-room'
        ? new THREE.MeshStandardMaterial({ map: createTileWallTexture(maxAniso), roughness: 0.45 })
        : layout === 'royal-bedroom'
          ? new THREE.MeshStandardMaterial({ color: '#6D143B', roughness: 0.8 })
          : new THREE.MeshStandardMaterial({ color: '#1F3A3D', roughness: 0.85 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 0.22), wallMat);
    backWall.position.set(0, 2.15, -2.2);
    backWall.receiveShadow = true;
    group.add(backWall);

    if (layout === 'royal-bedroom') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#FACC15',
        emissive: new THREE.Color('#FFD166'),
        emissiveIntensity: 1.8,
        toneMapped: false,
      });
      const chandelier = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 10, 24), goldMat);
      chandelier.rotation.x = Math.PI / 2;
      chandelier.position.set(0, 3.0, -0.2);
      group.add(chandelier);
    }
  } else if (layout === 'split-compare') {
    const floorMat = new THREE.MeshStandardMaterial({ color: theme.colors.floor, roughness: 0.65, metalness: 0.15 });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.3, 40), floorMat);
    floor.position.y = -0.15;
    floor.receiveShadow = true;
    group.add(floor);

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
