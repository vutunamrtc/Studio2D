import * as THREE from 'three';
import type { Character, Emotion, Pose, Viseme } from '../../../../packages/core/index.js';
import { springValue } from './deterministicMath.js';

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
  uniform float uOpacity;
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
      gl_FragColor = vec4(finalRgb, outlineMask * uOpacity);
    } else {
      if (tex.a < 0.08) discard;
      vec3 shadedTex = mix(tex.rgb, tex.rgb * uWarmTint, uWarmStrength);
      gl_FragColor = vec4(shadedTex, tex.a * uOpacity);
    }

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function drawEyesCanvas(ctx: CanvasRenderingContext2D, emotion: Emotion, outline: string): void {
  ctx.strokeStyle = outline;
  ctx.fillStyle = outline;
  ctx.lineCap = 'round';

  if (emotion === 'calm' || emotion === 'sleeping') {
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-28, -126);
    ctx.quadraticCurveTo(-18, -120, -8, -126);
    ctx.moveTo(8, -126);
    ctx.quadraticCurveTo(18, -120, 28, -126);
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

  if (emotion === 'happy' || emotion === 'proud' || emotion === 'laugh') {
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-29, -122);
    ctx.quadraticCurveTo(-18, -138, -7, -122);
    ctx.moveTo(7, -122);
    ctx.quadraticCurveTo(18, -138, 29, -122);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, -144);
    ctx.lineTo(-9, -146);
    ctx.moveTo(9, -146);
    ctx.lineTo(26, -144);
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

  if (emotion === 'surprised' || emotion === 'sweat' || emotion === 'electrocuted' || emotion === 'shocked') {
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    const eyeR = emotion === 'electrocuted' || emotion === 'shocked' ? 16 : 14;
    for (const cx of [-19, 19]) {
      ctx.beginPath();
      ctx.arc(cx, -124, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = outline;
    const pupilR = emotion === 'electrocuted' || emotion === 'shocked' ? 4.2 : 6;
    for (const cx of [-18, 18]) {
      ctx.beginPath();
      ctx.arc(cx, -124, pupilR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-30, -148);
    ctx.lineTo(-10, -143);
    ctx.moveTo(30, -148);
    ctx.lineTo(10, -143);
    ctx.stroke();
    return;
  }

  // Default / Angry / Determined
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
  ctx.lineWidth = emotion === 'angry' || emotion === 'determined' ? 6.8 : 5;
  ctx.beginPath();
  if (emotion === 'angry' || emotion === 'determined') {
    ctx.moveTo(-31, -143);
    ctx.lineTo(-7, -133);
    ctx.moveTo(31, -143);
    ctx.lineTo(7, -133);
  } else {
    ctx.moveTo(-28, -144);
    ctx.lineTo(-10, -146);
    ctx.moveTo(10, -146);
    ctx.lineTo(28, -144);
  }
  ctx.stroke();
}

function drawVisemeMouth(
  ctx: CanvasRenderingContext2D,
  viseme: Viseme,
  emotion: Emotion,
  outline: string,
  mouthLevel = 1,
): void {
  ctx.strokeStyle = outline;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const openScale = mouthLevel === 0 ? 0.72 : mouthLevel === 2 ? 1.2 : 1.0;

  if (emotion === 'electrocuted' || emotion === 'shocked') {
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -94, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (viseme === 'REST') {
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    if (emotion === 'happy' || emotion === 'laugh' || emotion === 'proud' || emotion === 'calm') {
      ctx.moveTo(-16, -98);
      ctx.quadraticCurveTo(0, -83, 16, -98);
    } else if (emotion === 'sad' || emotion === 'angry' || emotion === 'determined') {
      ctx.moveTo(-14, -93);
      ctx.quadraticCurveTo(0, -101, 14, -93);
    } else {
      ctx.moveTo(-13, -96);
      ctx.quadraticCurveTo(0, -93, 13, -96);
    }
    ctx.stroke();
    return;
  }

  if (viseme === 'M') {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-15, -96);
    ctx.lineTo(15, -96);
    ctx.stroke();
    return;
  }

  if (viseme === 'A') {
    const ry = 14.5 * openScale;
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -95, 16 + mouthLevel, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, -95 - ry + 2.5, 20, 5);
    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.ellipse(0, -95 + ry - 5, 9.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (viseme === 'O') {
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -95, 11.5, 14 * openScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (viseme === 'U') {
    ctx.fillStyle = '#7F1D1D';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -95, 8.5, 9 * openScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  const eHeight = Math.round(13 * openScale);
  ctx.fillStyle = '#7F1D1D';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-17, -96 - eHeight / 2, 34, eHeight, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-13, -96 - eHeight / 2 + 2, 26, 4.5, 2);
  ctx.fill();
}

function drawCatCartoon(
  ctx: CanvasRenderingContext2D,
  character: Character,
  emotion: Emotion,
  talkStep: number,
): void {
  const fur = character.appearance.furColor || character.appearance.headColor || '#9CA3AF';
  const outline = character.appearance.outlineColor || '#111827';
  const isShocked = emotion === 'electrocuted' || emotion === 'shocked';
  const isSleeping = emotion === 'sleeping';

  ctx.save();
  ctx.translate(256, 515);
  ctx.scale(1.55, 1.55);
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isSleeping) {
    // Curled loaf sleeping cat
    ctx.fillStyle = fur;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, -28, 72, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ears
    ctx.beginPath();
    ctx.moveTo(-46, -54);
    ctx.lineTo(-56, -84);
    ctx.lineTo(-24, -64);
    ctx.moveTo(-12, -62);
    ctx.lineTo(-2, -88);
    ctx.lineTo(14, -60);
    ctx.fill();
    ctx.stroke();

    // Closed peaceful eyes
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-48, -36);
    ctx.quadraticCurveTo(-38, -28, -28, -36);
    ctx.moveTo(-20, -36);
    ctx.quadraticCurveTo(-10, -28, 0, -36);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isShocked) {
    // Spiky frizzed electrocuted fur silhouette + zigzag tail!
    ctx.fillStyle = '#94A3B8';
    ctx.lineWidth = 7;

    // Puffed zigzag tail on right
    ctx.beginPath();
    ctx.moveTo(42, -32);
    ctx.lineTo(74, -56);
    ctx.lineTo(58, -74);
    ctx.lineTo(86, -104);
    ctx.lineTo(66, -124);
    ctx.lineTo(90, -152);
    ctx.lineTo(58, -148);
    ctx.lineTo(44, -118);
    ctx.lineTo(56, -94);
    ctx.lineTo(36, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spiky radial body
    ctx.beginPath();
    const spikes = 22;
    for (let i = 0; i < spikes; i += 1) {
      const a = (i / spikes) * Math.PI * 2;
      const r = i % 2 === 0 ? 78 : 54;
      const x = Math.cos(a) * r;
      const y = -76 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stiff little paws
    ctx.fillStyle = '#CBD5E1';
    for (const px of [-36, -12, 12, 36]) {
      ctx.beginPath();
      ctx.ellipse(px, -4, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Wide yellow shocked eyes
    for (const ex of [-22, 22]) {
      ctx.fillStyle = '#FACC15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ex, -84, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(ex, -84, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Electric arcs around ears
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-78, -118);
    ctx.lineTo(-92, -132);
    ctx.lineTo(-76, -142);
    ctx.moveTo(74, -128);
    ctx.lineTo(92, -142);
    ctx.lineTo(78, -158);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Normal sitting cute grey cat
  // Curled tail
  ctx.lineWidth = 10;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.moveTo(42, -14);
  ctx.quadraticCurveTo(82, -14, 72, -56);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = fur;
  ctx.stroke();

  // Body
  ctx.fillStyle = fur;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.ellipse(0, -48, 48, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lighter belly oval
  ctx.fillStyle = '#D1D5DB';
  ctx.beginPath();
  ctx.ellipse(0, -34, 24, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front paws
  ctx.fillStyle = fur;
  for (const px of [-20, 20]) {
    ctx.beginPath();
    ctx.ellipse(px, -4, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, -118, 46, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pointed ears
  for (const dir of [-1, 1]) {
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(dir * 16, -148);
    ctx.lineTo(dir * 38, -182);
    ctx.lineTo(dir * 44, -138);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.moveTo(dir * 22, -148);
    ctx.lineTo(dir * 35, -170);
    ctx.lineTo(dir * 38, -144);
    ctx.closePath();
    ctx.fill();
  }

  // Cat eyes
  if (emotion === 'calm' || emotion === 'happy') {
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-24, -120);
    ctx.quadraticCurveTo(-16, -128, -8, -120);
    ctx.moveTo(8, -120);
    ctx.quadraticCurveTo(16, -128, 24, -120);
    ctx.stroke();
  } else {
    for (const ex of [-17, 17]) {
      ctx.fillStyle = '#FACC15';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(ex, -120, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.ellipse(ex, -120, 3.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute nose & mouth
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.moveTo(-5, -108);
  ctx.lineTo(5, -108);
  ctx.lineTo(0, -102);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -102);
  ctx.quadraticCurveTo(-6, -95, -12, -100);
  ctx.moveTo(0, -102);
  ctx.quadraticCurveTo(6, -95, 12, -100);
  ctx.stroke();

  // Whiskers
  ctx.lineWidth = 3.5;
  const wJitter = talkStep % 2 === 0 ? 0 : 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 26, -108);
    ctx.lineTo(dir * 52, -112 + wJitter);
    ctx.moveTo(dir * 26, -102);
    ctx.lineTo(dir * 52, -102);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRoyalGuard(
  ctx: CanvasRenderingContext2D,
  character: Character,
  emotion: Emotion,
  viseme: Viseme,
  talkStep: number,
): void {
  const app = character.appearance;
  const headColor = app.headColor || '#F3C794';
  const outline = app.outlineColor || '#111827';

  ctx.save();
  ctx.translate(256, 540);
  ctx.scale(1.36, 1.36);

  // Legs
  ctx.strokeStyle = outline;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -8);
  ctx.lineTo(-18, 48);
  ctx.moveTo(18, -8);
  ctx.lineTo(18, 48);
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.lineWidth = 5;
  for (const sx of [-22, 22]) {
    ctx.beginPath();
    ctx.ellipse(sx, 50, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Scarlet Red Tunic
  ctx.fillStyle = '#DC2626';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.roundRect(-42, -96, 84, 94, 34);
  ctx.fill();
  ctx.stroke();

  // White cross straps (X) & white belt
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-30, -90);
  ctx.lineTo(30, -24);
  ctx.moveTo(30, -90);
  ctx.lineTo(-30, -24);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-40, -32, 80, 10);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-9, -34, 18, 14);

  // Arms holding brass conduction rods
  const jitter = emotion === 'shocked' ? (talkStep % 2 === 0 ? -12 : 12) : 0;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.moveTo(-40, -68);
  ctx.lineTo(-68, -42 + jitter);
  ctx.moveTo(40, -68);
  ctx.lineTo(68, -42 - jitter);
  ctx.stroke();

  // Head
  ctx.fillStyle = headColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(0, -132, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tall Black Bearskin Hat
  ctx.fillStyle = '#18181B';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.roundRect(-52, -264, 104, 122, 46);
  ctx.fill();
  ctx.stroke();

  // Gold chin strap
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -132, 46, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  drawEyesCanvas(ctx, emotion, outline);
  drawVisemeMouth(ctx, viseme, emotion, outline);

  ctx.restore();
}

function drawProceduralTorso(
  ctx: CanvasRenderingContext2D,
  app: Character['appearance'],
  pose: Pose,
): void {
  const shirtColor = app.shirtColor || '#1D4ED8';
  const apronColor = app.apronColor || '#FEF3C7';
  const scarfColor = app.scarfColor || '#D62828';
  const outline = app.outlineColor || '#111827';
  const topStyle = app.topStyle ?? 'tshirt';
  const accessory = app.accessory ?? 'none';

  // Base torso
  ctx.fillStyle = topStyle === 'lab-coat' ? '#F8FAFC' : shirtColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-46, -98, 92, 96, 40);
  ctx.fill();
  ctx.stroke();

  if (pose === 'bed-rest') return;

  if (topStyle === 'hoodie') {
    // Hood rim + kangaroo pocket + drawstrings
    ctx.fillStyle = shirtColor;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(0, -90, 32, 11, 0, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-24, -42, 48, 28, 10);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -82);
    ctx.lineTo(-10, -60);
    ctx.moveTo(10, -82);
    ctx.lineTo(10, -60);
    ctx.stroke();
  } else if (topStyle === 'dress-shirt') {
    // Collar + buttons
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-22, -96);
    ctx.lineTo(-4, -80);
    ctx.lineTo(-18, -74);
    ctx.closePath();
    ctx.moveTo(22, -96);
    ctx.lineTo(4, -80);
    ctx.lineTo(18, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outline;
    for (const by of [-62, -44, -26]) {
      ctx.beginPath();
      ctx.arc(0, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (topStyle === 'vest') {
    // Inner white tee V-neck over colored vest
    ctx.fillStyle = '#F8FAFC';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-18, -96);
    ctx.lineTo(18, -96);
    ctx.lineTo(0, -60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outline;
    for (const by of [-48, -32, -16]) {
      ctx.beginPath();
      ctx.arc(0, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (topStyle === 'ao-dai') {
    // Mandarin collar + front flowing flap
    ctx.fillStyle = shirtColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-20, -102, 40, 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-24, -18, 48, 36, 10);
    ctx.fill();
    ctx.stroke();
  } else if (topStyle === 'ao-ba-ba') {
    // Center seam + two front pockets
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -94);
    ctx.lineTo(0, -8);
    ctx.stroke();
    for (const px of [-24, 24]) {
      ctx.beginPath();
      ctx.roundRect(px - 10, -40, 20, 20, 4);
      ctx.stroke();
    }
  } else if (topStyle === 'apron') {
    ctx.fillStyle = apronColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-24, -82, 48, 76, 8);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-12, -52, 24, 18, 4);
    ctx.stroke();
  } else if (topStyle === 'lab-coat') {
    // Inner shirt V + coat lapels + pocket
    ctx.fillStyle = shirtColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-16, -96);
    ctx.lineTo(16, -96);
    ctx.lineTo(0, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(0, -4);
    ctx.roundRect(12, -54, 18, 20, 3);
    ctx.stroke();
  } else {
    // T-shirt neckline + subtle chest stripe
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, -96, 18, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }

  // Accessories on torso/neck
  if (accessory === 'tie') {
    ctx.fillStyle = scarfColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-7, -86);
    ctx.lineTo(7, -86);
    ctx.lineTo(9, -42);
    ctx.lineTo(0, -30);
    ctx.lineTo(-9, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'bowtie') {
    ctx.fillStyle = scarfColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-16, -96);
    ctx.lineTo(0, -88);
    ctx.lineTo(-16, -80);
    ctx.closePath();
    ctx.moveTo(16, -96);
    ctx.lineTo(0, -88);
    ctx.lineTo(16, -80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'scarf') {
    ctx.fillStyle = scarfColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, -96);
    ctx.lineTo(26, -96);
    ctx.lineTo(0, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawProceduralHair(
  ctx: CanvasRenderingContext2D,
  hairStyle: NonNullable<Character['appearance']['hairStyle']>,
  hairColor: string,
  outline: string,
  talkStep: number,
): void {
  if (hairStyle === 'bald') return;

  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-48, -162);
    ctx.lineTo(-34, -202);
    ctx.lineTo(-14, -182);
    ctx.lineTo(0, -210);
    ctx.lineTo(16, -182);
    ctx.lineTo(36, -200);
    ctx.lineTo(48, -162);
    ctx.quadraticCurveTo(0, -180, -48, -162);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'bob') {
    ctx.beginPath();
    ctx.moveTo(-58, -124);
    ctx.bezierCurveTo(-64, -198, 64, -198, 58, -124);
    ctx.lineTo(48, -118);
    ctx.quadraticCurveTo(44, -162, 0, -170);
    ctx.quadraticCurveTo(-44, -162, -48, -118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.ellipse(48, -150, 16, 30, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-50, -164);
    ctx.bezierCurveTo(-42, -202, 42, -202, 50, -164);
    ctx.quadraticCurveTo(0, -176, -50, -164);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -204, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-48, -166);
    ctx.bezierCurveTo(-40, -198, 40, -198, 48, -166);
    ctx.quadraticCurveTo(0, -178, -48, -166);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'curly') {
    for (const [cx, cy, r] of [
      [-38, -176, 16],
      [-16, -190, 18],
      [14, -190, 18],
      [38, -176, 16],
    ] as const) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hairStyle === 'side-part') {
    ctx.beginPath();
    ctx.moveTo(-50, -162);
    ctx.bezierCurveTo(-36, -202, 34, -202, 52, -164);
    ctx.quadraticCurveTo(14, -158, -14, -176);
    ctx.quadraticCurveTo(-32, -162, -50, -162);
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic short bangs + antenna ahoge
    ctx.beginPath();
    ctx.moveTo(-42, -172);
    ctx.quadraticCurveTo(-24, -194, -8, -178);
    ctx.quadraticCurveTo(8, -194, 24, -178);
    ctx.quadraticCurveTo(38, -186, 44, -170);
    ctx.quadraticCurveTo(0, -184, -42, -172);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -190);
    ctx.lineTo(14 + (talkStep % 2 === 0 ? 4 : -4), -212);
    ctx.stroke();
  }
}

function drawHeadAccessories(
  ctx: CanvasRenderingContext2D,
  glasses: boolean,
  accessory: Character['appearance']['accessory'],
  outline: string,
): void {
  if (glasses || accessory === 'glasses') {
    ctx.strokeStyle = outline;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 4.5;
    for (const ex of [-20, 20]) {
      ctx.beginPath();
      ctx.arc(ex, -132, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-4, -132);
    ctx.lineTo(4, -132);
    ctx.moveTo(-54, -135);
    ctx.lineTo(-36, -133);
    ctx.moveTo(36, -133);
    ctx.lineTo(54, -135);
    ctx.stroke();
  }

  if (accessory === 'headset') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -136, 63, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.lineWidth = 4.5;
    for (const sx of [-62, 62]) {
      ctx.beginPath();
      ctx.roundRect(sx - 8, -148, 16, 30, 8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-58, -124);
    ctx.quadraticCurveTo(-48, -96, -22, -96);
    ctx.stroke();
  }
}

function renderCharacterCanvasTexture(
  character: Character,
  emotion: Emotion,
  pose: Pose,
  viseme: Viseme,
  talkStep: number,
  mouthLevel: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (character.style === 'cat-cartoon') {
    drawCatCartoon(ctx, character, emotion, talkStep);
  } else if (character.style === 'royal-guard') {
    drawRoyalGuard(ctx, character, emotion, viseme, talkStep);
  } else {
    const app = character.appearance;
    const headColor = app.headColor || '#F3C794';
    const pantsColor = app.pantsColor || '#1E293B';
    const outline = app.outlineColor || '#111827';
    const hat = app.hat || 'none';
    const hatColor = app.hatColor || '#DC2626';
    const ageGroup = app.ageGroup ?? 'adult';
    const ageScale = ageGroup === 'kid' ? 0.86 : ageGroup === 'teen' ? 0.94 : ageGroup === 'elder' ? 0.97 : 1.0;
    const isElectrocuted = emotion === 'electrocuted' || emotion === 'shocked';

    ctx.save();
    ctx.translate(256, pose === 'bed-rest' ? 600 : 535);
    ctx.scale(1.42 * ageScale, 1.42 * ageScale);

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
      // Legs (hidden in bed-rest, bent in kneel)
      if (pose !== 'bed-rest') {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 11.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (pose === 'kneel') {
          ctx.moveTo(-22, -12);
          ctx.lineTo(-42, 24);
          ctx.lineTo(-10, 38);
          ctx.moveTo(22, -12);
          ctx.lineTo(40, 24);
          ctx.lineTo(12, 38);
        } else {
          ctx.moveTo(-22, -12);
          ctx.lineTo(-22, 48);
          ctx.moveTo(22, -12);
          ctx.lineTo(22, 48);
        }
        ctx.stroke();

        ctx.fillStyle = pantsColor;
        ctx.lineWidth = 6;
        const shoeY = pose === 'kneel' ? 40 : 50;
        for (const sx of [-26, 26]) {
          ctx.beginPath();
          ctx.ellipse(sx, shoeY, 22, 10.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Procedural outfit torso + accessories
      drawProceduralTorso(ctx, app, pose);

      // Arms based on pose
      ctx.strokeStyle = outline;
      ctx.lineWidth = 10.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (pose === 'cheer') {
        ctx.moveTo(-44, -72);
        ctx.quadraticCurveTo(-78, -110, -68, -148);
        ctx.moveTo(44, -72);
        ctx.quadraticCurveTo(78, -110, 68, -148);
      } else if (pose === 'crank') {
        ctx.moveTo(-44, -72);
        ctx.quadraticCurveTo(-72, -52, -62, -22 + armWave);
        ctx.moveTo(44, -72);
        ctx.quadraticCurveTo(76, -50, 56, -24 - armWave);
      } else if (pose === 'kneel') {
        ctx.moveTo(-44, -72);
        ctx.quadraticCurveTo(-64, -30, -48, 8);
        ctx.moveTo(44, -72);
        ctx.quadraticCurveTo(78, -32, 74, 18 + armWave * 0.5);
      } else {
        ctx.moveTo(-44, -72);
        ctx.quadraticCurveTo(-70, -34, -58, 2 + armWave);
        ctx.moveTo(44, -72);
        ctx.quadraticCurveTo(70, -34, 58, 2 - armWave);
      }
      ctx.stroke();
    }

    // Head + cel-shade crescent
    ctx.fillStyle = headColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, -136, 59, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -136, 55, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.arc(16, -136, 55, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();
    ctx.restore();

    // Hair / Electrocuted spikes / Hat
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    if (isElectrocuted) {
      // Iconic radial standing hair spikes from reference video!
      ctx.fillStyle = '#451A03';
      ctx.lineWidth = 6;
      const spikeAngles = [-2.65, -2.25, -1.9, -1.55, -1.2, -0.85, -0.45];
      for (const a of spikeAngles) {
        const bx = Math.cos(a) * 55;
        const by = -136 + Math.sin(a) * 55;
        const tx = Math.cos(a) * 102;
        const ty = -136 + Math.sin(a) * 102;
        ctx.beginPath();
        ctx.moveTo(bx - Math.sin(a) * 9, by + Math.cos(a) * 9);
        ctx.lineTo(tx, ty);
        ctx.lineTo(bx + Math.sin(a) * 9, by - Math.cos(a) * 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (hat === 'cap') {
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
      drawProceduralHair(ctx, app.hairStyle ?? 'short', app.hairColor || '#451A03', outline, talkStep);
    }

    drawEyesCanvas(ctx, emotion, outline);
    drawVisemeMouth(ctx, viseme, emotion, outline, mouthLevel);
    drawHeadAccessories(ctx, Boolean(app.glasses), app.accessory ?? 'none', outline);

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
  }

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
    geom.translate(0, planeH / 2 - 0.14, 0);

    const initialTex = this.getTexture('neutral', 'idle', 'REST', 0, 1);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: initialTex },
        uOutlineColor: { value: new THREE.Color('#FFFFFF') },
        uOutlineWidth: { value: 0.017 },
        uUseOutline: { value: character.appearance.stickerOutline !== false ? 1.0 : 0.0 },
        uWarmTint: { value: new THREE.Color(warmTintHex) },
        uWarmStrength: { value: 0.16 },
        uOpacity: { value: 1.0 },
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

    const shadowGeom = new THREE.PlaneGeometry(1.35, 0.72);
    shadowGeom.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.shadowDisc = new THREE.Mesh(shadowGeom, shadowMat);
    this.shadowDisc.position.y = 0.018;
    this.group.add(this.shadowDisc);
  }

  private getTexture(
    emotion: Emotion,
    pose: Pose,
    viseme: Viseme,
    talkStep: number,
    mouthLevel = 1,
  ): THREE.CanvasTexture {
    const key = `${emotion}:${pose}:${viseme}:${mouthLevel}:${talkStep}`;
    const existing = this.textureCache.get(key);
    if (existing) return existing;
    const tex = renderCharacterCanvasTexture(
      this.character,
      emotion,
      pose,
      viseme,
      talkStep,
      mouthLevel,
      this.maxAnisotropy,
    );
    this.textureCache.set(key, tex);
    return tex;
  }

  updateAtFrame(params: {
    position: [number, number, number];
    rotation?: [number, number, number];
    baseScale: number;
    facing: 'left' | 'right';
    emotion: Emotion;
    pose?: Pose;
    opacity?: number;
    viseme: Viseme;
    mouthOpen?: number;
    isSpeaking: boolean;
    localFrame: number;
    emotionAgeFrames: number;
    fps: number;
    cameraPosition: THREE.Vector3;
  }): void {
    const {
      position,
      rotation,
      baseScale,
      facing,
      emotion,
      pose = 'idle',
      opacity = 1,
      viseme,
      mouthOpen = 0.5,
      isSpeaking,
      localFrame,
      emotionAgeFrames,
      fps,
      cameraPosition,
    } = params;

    const mouthLevel = mouthOpen < 0.25 ? 0 : mouthOpen >= 0.58 ? 2 : 1;
    const talkStep =
      isSpeaking || emotion === 'electrocuted' || emotion === 'shocked' || pose === 'crank'
        ? Math.floor(localFrame / 2.5) % 2
        : 0;
    const texKey = `${emotion}:${pose}:${viseme}:${mouthLevel}:${talkStep}`;
    if (texKey !== this.currentTexKey) {
      const tex = this.getTexture(emotion, pose, viseme, talkStep, mouthLevel);
      this.material.uniforms.uMap!.value = tex;
      this.depthMaterial.map = tex;
      this.depthMaterial.needsUpdate = true;
      this.currentTexKey = texKey;
    }

    this.material.uniforms.uOpacity!.value = opacity;

    const entrySpring = springValue({ frame: localFrame, fps, stiffness: 210, damping: 14 });
    const emoBounce = springValue({ frame: emotionAgeFrames, fps, stiffness: 260, damping: 12 });
    const squashImpulse = (1 - emoBounce) * 0.16;

    const shockJitterX =
      emotion === 'electrocuted' || emotion === 'shocked' ? (talkStep === 0 ? -0.04 : 0.04) : 0;
    const steppedBob = isSpeaking ? (talkStep === 0 ? 0.032 : 0) : Math.sin((localFrame / fps) * 2.2) * 0.012;
    const flipX = facing === 'left' ? -1 : 1;

    const scaleX = baseScale * (0.88 + 0.12 * entrySpring) * (1 + squashImpulse) * flipX;
    const scaleY = baseScale * (0.88 + 0.12 * entrySpring) * (1 - squashImpulse * 0.85);

    this.group.position.set(position[0] + shockJitterX, position[1], position[2]);
    this.mesh.position.y = steppedBob;
    this.mesh.scale.set(scaleX, scaleY, baseScale);
    this.shadowDisc.visible = position[1] <= 0.15 && pose !== 'bed-rest';

    const dx = cameraPosition.x - position[0];
    const dz = cameraPosition.z - position[2];
    const extraZ = rotation ? rotation[2] : 0;
    this.mesh.rotation.set(0, Math.atan2(dx, dz), extraZ);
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
