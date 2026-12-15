import * as THREE from 'three';
import type { Character, Emotion, Viseme } from '../../../../packages/core/index.js';
import { springValue } from './deterministicMath.js';

/**
 * Custom GLSL Sticker Shader (Sprint 2 Task 2.3):
 * - Tự động vẽ viền trắng sticker decal mượt quanh vùng alpha > 0.1 (8 hướng mẫu láng giềng)
 * - Hỗ trợ pha nhẹ ánh sáng ấm môi trường để nhân vật 2D hòa nhập vào sàn/bàn 3D
 */
const STICKER_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STICKER_FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform vec3 uOutlineColor;
  uniform float uOutlineWidth;
  uniform float uUseOutline;
  uniform vec3 uWarmTint;
  uniform float uWarmStrength;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);

    if (uUseOutline > 0.5) {
      float maxAlpha = tex.a;
      vec2 stepUv = vec2(uOutlineWidth, uOutlineWidth * 0.8);

      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2( stepUv.x,  0.0)).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2(-stepUv.x,  0.0)).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2( 0.0,  stepUv.y)).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2( 0.0, -stepUv.y)).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2( stepUv.x,  stepUv.y) * 0.707).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2(-stepUv.x,  stepUv.y) * 0.707).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2( stepUv.x, -stepUv.y) * 0.707).a);
      maxAlpha = max(maxAlpha, texture2D(uMap, vUv + vec2(-stepUv.x, -stepUv.y) * 0.707).a);

      float outlineMask = smoothstep(0.12, 0.35, maxAlpha);
      if (outlineMask < 0.05) discard;

      vec3 shadedTex = mix(tex.rgb, tex.rgb * uWarmTint, uWarmStrength);
      vec3 finalRgb = mix(uOutlineColor, shadedTex, smoothstep(0.32, 0.72, tex.a));
      gl_FragColor = vec4(finalRgb, outlineMask);
    } else {
      if (tex.a < 0.08) discard;
      vec3 shadedTex = mix(tex.rgb, tex.rgb * uWarmTint, uWarmStrength);
      gl_FragColor = vec4(shadedTex, tex.a);
    }

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function drawEyesCanvas(ctx: CanvasRenderingContext2D, emotion: Emotion, outline: string): void {
  ctx.strokeStyle = outline;
  ctx.fillStyle = outline;
  ctx.lineCap = 'round';

  if (emotion === 'calm') {
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-28, -126);
    ctx.quadraticCurveTo(-18, -121, -8, -126);
    ctx.moveTo(8, -126);
    ctx.quadraticCurveTo(18, -121, 28, -126);
    ctx.stroke();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-26, -142);
    ctx.lineTo(-8, -138);
    ctx.moveTo(26, -142);
    ctx.lineTo(8, -138);
    ctx.stroke();
    return;
  }

  if (emotion === 'tired' || emotion === 'thinking') {
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 4.5;
    for (const cx of [-18, 18]) {
      ctx.beginPath();
      ctx.ellipse(cx, -124, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = outline;
    for (const cx of [-17, 19]) {
      ctx.beginPath();
      ctx.arc(cx, -122, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-32, -129);
    ctx.lineTo(-4, -125);
    ctx.moveTo(4, -125);
    ctx.lineTo(32, -129);
    ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-28, -144);
    ctx.lineTo(-8, -140);
    ctx.moveTo(8, -140);
    ctx.lineTo(28, -144);
    ctx.stroke();
    return;
  }

  if (emotion === 'surprised' || emotion === 'sweat') {
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 4.5;
    for (const cx of [-19, 19]) {
      ctx.beginPath();
      ctx.arc(cx, -124, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = outline;
    for (const cx of [-18, 18]) {
      ctx.beginPath();
      ctx.arc(cx, -124, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    for (const cx of [-16, 20]) {
      ctx.beginPath();
      ctx.arc(cx, -126, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-29, -146);
    ctx.lineTo(-9, -142);
    ctx.moveTo(29, -146);
    ctx.lineTo(9, -142);
    ctx.stroke();
    return;
  }

  // Default / Happy / Laugh / Angry
  for (const cx of [-18, 18]) {
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(cx, -125, 8.8, 10.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx + 2.6, -129, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = outline;
  ctx.lineWidth = emotion === 'angry' ? 6.5 : 5;
  ctx.beginPath();
  if (emotion === 'angry') {
    ctx.moveTo(-30, -142);
    ctx.lineTo(-8, -133);
    ctx.moveTo(30, -142);
    ctx.lineTo(8, -133);
  } else {
    ctx.moveTo(-28, -144);
    ctx.lineTo(-10, -146);
    ctx.moveTo(10, -146);
    ctx.lineTo(28, -144);
  }
  ctx.stroke();
}

/**
 * Vẽ 6 khẩu hình miệng Tiếng Việt (Viseme: A, O, E, U, M, REST).
 */
function drawVisemeMouth(ctx: CanvasRenderingContext2D, viseme: Viseme, emotion: Emotion, outline: string): void {
  ctx.strokeStyle = outline;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (viseme === 'REST') {
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    if (emotion === 'happy' || emotion === 'laugh' || emotion === 'calm') {
      ctx.moveTo(-16, -98);
      ctx.quadraticCurveTo(0, -84, 16, -98);
    } else if (emotion === 'sad' || emotion === 'angry') {
      ctx.moveTo(-14, -92);
      ctx.quadraticCurveTo(0, -102, 14, -92);
    } else {
      ctx.moveTo(-13, -96);
      ctx.quadraticCurveTo(0, -93, 13, -96);
    }
    ctx.stroke();
    return;
  }

  if (viseme === 'M') {
    // Khép môi (m, b, p)
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-15, -96);
    ctx.lineTo(15, -96);
    ctx.stroke();
    return;
  }

  if (viseme === 'A') {
    // Mở rộng chữ A (a, ă, â) + răng trên & lưỡi
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -95, 17, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.rect(-10, -107, 20, 5.5);
    ctx.fill();

    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.ellipse(0, -85, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (viseme === 'O') {
    // Tròn môi chữ O (o, ô, ơ)
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -95, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (viseme === 'U') {
    // Chúm môi nhỏ chữ U (u, ư)
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -95, 8.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // E (e, ê, i, y) — dẹt ngang thấy răng
  ctx.fillStyle = '#7F1D1D';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-17, -103, 34, 14, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-13, -101, 26, 5.5, 2);
  ctx.fill();
}

function renderCharacterCanvasTexture(
  character: Character,
  emotion: Emotion,
  viseme: Viseme,
  talkStep: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const app = character.appearance;
  const headColor = app.headColor || '#F6C99E';
  const shirtColor = app.shirtColor || '#1D4ED8';
  const pantsColor = app.pantsColor || '#1E293B';
  const outline = app.outlineColor || '#111827';
  const hat = app.hat || 'none';
  const hatColor = app.hatColor || '#DC2626';

  ctx.save();
  // Đặt gốc ở chân nhân vật (bottom-center để đứng khít sàn 3D)
  ctx.translate(256, 535);
  ctx.scale(1.42, 1.42);

  const armWave = talkStep % 2 === 0 ? 10 : -10;
  const isStickman = character.style === 'stickman';

  if (isStickman) {
    ctx.strokeStyle = outline;
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-22, -16);
    ctx.lineTo(-26, 48);
    ctx.moveTo(22, -16);
    ctx.lineTo(26, 48);
    ctx.moveTo(0, -92);
    ctx.lineTo(0, -16);
    ctx.stroke();

    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, -76);
    ctx.quadraticCurveTo(-54, -44, -58, -10 + armWave);
    ctx.moveTo(0, -76);
    ctx.quadraticCurveTo(54, -44, 58, -10 - armWave);
    ctx.stroke();
  } else {
    // Chân & giày
    ctx.strokeStyle = outline;
    ctx.lineWidth = 11.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -12);
    ctx.lineTo(-22, 48);
    ctx.moveTo(22, -12);
    ctx.lineTo(22, 48);
    ctx.stroke();

    ctx.fillStyle = pantsColor;
    ctx.lineWidth = 6;
    for (const sx of [-26, 26]) {
      ctx.beginPath();
      ctx.ellipse(sx, 50, 22, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Thân áo + yếm + khăn quàng đỏ đặc trưng Boong
    ctx.fillStyle = shirtColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-46, -98, 92, 96, 44);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-20, -82, 40, 76, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    ctx.lineWidth = 5.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, -96);
    ctx.lineTo(24, -96);
    ctx.lineTo(0, -66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tay
    ctx.strokeStyle = outline;
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-44, -72);
    ctx.quadraticCurveTo(-70, -34, -58, 2 + armWave);
    ctx.moveTo(44, -72);
    ctx.quadraticCurveTo(70, -34, 58, 2 - armWave);
    ctx.stroke();

    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(-58, 4 + armWave, 10, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(58, 4 - armWave, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Đầu tròn + đổ bóng cel-shade bên phải
  ctx.fillStyle = headColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, -136, 59, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cel shadow crescent
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, -136, 55, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.arc(16, -136, 55, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.fill();
  ctx.restore();

  // Mũ / Tóc mái + chỏm ăng-ten
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  if (hat === 'cap') {
    ctx.fillStyle = hatColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-56, -144);
    ctx.bezierCurveTo(-54, -206, 54, -206, 56, -144);
    ctx.quadraticCurveTo(0, -136, -56, -144);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-56, -144);
    ctx.quadraticCurveTo(12, -134, 78, -140);
    ctx.quadraticCurveTo(58, -154, 22, -148);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'non-la') {
    ctx.fillStyle = '#FDE68A';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -214);
    ctx.lineTo(-86, -138);
    ctx.lineTo(86, -138);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'beanie') {
    ctx.fillStyle = hatColor;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(0, -154, 54, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -208, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#451A03';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-40, -174);
    ctx.quadraticCurveTo(-24, -192, -8, -178);
    ctx.quadraticCurveTo(8, -192, 24, -178);
    ctx.quadraticCurveTo(38, -186, 44, -170);
    ctx.quadraticCurveTo(0, -184, -40, -174);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -190);
    ctx.lineTo(14 + (talkStep % 2 === 0 ? 4 : -4), -214);
    ctx.stroke();
  }

  // Mắt & Miệng (Viseme tiếng Việt)
  drawEyesCanvas(ctx, emotion, outline);
  drawVisemeMouth(ctx, viseme, emotion, outline);

  // Giọt mồ hôi khi emotion === 'sweat'
  if (emotion === 'sweat') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(44, -152);
    ctx.bezierCurveTo(56, -132, 58, -116, 44, -111);
    ctx.bezierCurveTo(30, -116, 32, -132, 44, -152);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class StickerActorRig {
  readonly group: THREE.Group;
  readonly mesh: THREE.Mesh;
  readonly shadowDisc: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  readonly depthMaterial: THREE.MeshDepthMaterial;
  private textureCache = new Map<string, THREE.CanvasTexture>();
  private currentTexKey = '';
  private maxAnisotropy: number;

  constructor(
    readonly character: Character,
    maxAnisotropy: number,
    warmTintHex = '#FFF1DB',
  ) {
    this.maxAnisotropy = maxAnisotropy;
    this.group = new THREE.Group();
    this.group.name = `actor-${character.id}`;

    const planeW = 1.68;
    const planeH = 2.1;
    const geom = new THREE.PlaneGeometry(planeW, planeH);
    // Pivot tại chân (bottom-center) để đứng khít sàn 3D
    geom.translate(0, planeH / 2 - 0.14, 0);

    const initialTex = this.getTexture('neutral', 'REST', 0);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: initialTex },
        uOutlineColor: { value: new THREE.Color('#FFFFFF') },
        uOutlineWidth: { value: 0.017 },
        uUseOutline: { value: character.appearance.stickerOutline !== false ? 1.0 : 0.0 },
        uWarmTint: { value: new THREE.Color(warmTintHex) },
        uWarmStrength: { value: 0.16 },
      },
      vertexShader: STICKER_VERTEX_SHADER,
      fragmentShader: STICKER_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
    });

    this.depthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: initialTex,
      alphaTest: 0.4,
    });

    this.mesh = new THREE.Mesh(geom, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = false;
    this.mesh.customDepthMaterial = this.depthMaterial;
    this.group.add(this.mesh);

    // Contact shadow disc trực tiếp dưới chân nhân vật (tránh cảm giác lơ lửng)
    const shadowGeom = new THREE.PlaneGeometry(1.35, 0.72);
    shadowGeom.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.shadowDisc = new THREE.Mesh(shadowGeom, shadowMat);
    this.shadowDisc.position.y = 0.018;
    this.group.add(this.shadowDisc);
  }

  private getTexture(emotion: Emotion, viseme: Viseme, talkStep: number): THREE.CanvasTexture {
    const key = `${emotion}:${viseme}:${talkStep}`;
    const existing = this.textureCache.get(key);
    if (existing) return existing;
    const tex = renderCharacterCanvasTexture(this.character, emotion, viseme, talkStep, this.maxAnisotropy);
    this.textureCache.set(key, tex);
    return tex;
  }

  updateAtFrame(params: {
    position: [number, number, number];
    baseScale: number;
    facing: 'left' | 'right';
    emotion: Emotion;
    viseme: Viseme;
    isSpeaking: boolean;
    localFrame: number;
    emotionAgeFrames: number;
    fps: number;
    cameraPosition: THREE.Vector3;
  }): void {
    const {
      position,
      baseScale,
      facing,
      emotion,
      viseme,
      isSpeaking,
      localFrame,
      emotionAgeFrames,
      fps,
      cameraPosition,
    } = params;

    // 12fps stepped talk cycle cho cảm giác hoạt hình thủ công (Sprint 2 Task 2.3)
    const talkStep = isSpeaking ? Math.floor(localFrame / 2.5) % 2 : 0;
    const texKey = `${emotion}:${viseme}:${talkStep}`;
    if (texKey !== this.currentTexKey) {
      const tex = this.getTexture(emotion, viseme, talkStep);
      this.material.uniforms.uMap!.value = tex;
      this.depthMaterial.map = tex;
      this.depthMaterial.needsUpdate = true;
      this.currentTexKey = texKey;
    }

    // Squash & Stretch spring khi xuất hiện hoặc đổi biểu cảm
    const entrySpring = springValue({ frame: localFrame, fps, stiffness: 210, damping: 14 });
    const emoBounce = springValue({ frame: emotionAgeFrames, fps, stiffness: 260, damping: 12 });
    const squashImpulse = (1 - emoBounce) * 0.16;

    const steppedBob = isSpeaking ? (talkStep === 0 ? 0.032 : 0) : Math.sin((localFrame / fps) * 2.2) * 0.012;
    const flipX = facing === 'left' ? -1 : 1;

    const scaleX = baseScale * (0.85 + 0.15 * entrySpring) * (1 + squashImpulse) * flipX;
    const scaleY = baseScale * (0.85 + 0.15 * entrySpring) * (1 - squashImpulse * 0.85);

    this.group.position.set(position[0], position[1], position[2]);
    this.mesh.position.y = steppedBob;
    this.mesh.scale.set(scaleX, scaleY, baseScale);

    // Cylindrical Billboarding: chỉ xoay theo trục Y hướng về camera để nhân vật luôn đứng thẳng
    const dx = cameraPosition.x - position[0];
    const dz = cameraPosition.z - position[2];
    this.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.depthMaterial.dispose();
    this.shadowDisc.geometry.dispose();
    const sMat = this.shadowDisc.material as THREE.MeshBasicMaterial;
    sMat.map?.dispose();
    sMat.dispose();
    for (const tex of this.textureCache.values()) {
      tex.dispose();
    }
    this.textureCache.clear();
  }
}
