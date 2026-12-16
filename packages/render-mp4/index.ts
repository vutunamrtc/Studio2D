import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  evaluateTargetAnimations,
  getThemePack,
  groupWordsIntoPhrases,
  type Character,
  type Script,
  type Timeline,
  type TimelineShot,
} from '../core/index.js';

import { getFfmpegBinSafe } from '../reverse-engineer/probe.js';

const execFileAsync = promisify(execFile);

function getFfmpegBin(): string {
  return getFfmpegBinSafe();
}

function parseHexRgb(hex: string, fallback: [number, number, number] = [30, 35, 50]): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    if (!Number.isNaN(r)) return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r)) return [r, g, b];
  }
  return fallback;
}

class SoftwareCanvas25D {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  private blendPixel(x: number, y: number, r: number, g: number, b: number, a: number): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height || a <= 0) return;
    const idx = (y * this.width + x) * 4;
    if (a >= 0.995) {
      this.data[idx] = r;
      this.data[idx + 1] = g;
      this.data[idx + 2] = b;
      this.data[idx + 3] = 255;
      return;
    }
    const inv = 1 - a;
    this.data[idx] = Math.round(r * a + this.data[idx]! * inv);
    this.data[idx + 1] = Math.round(g * a + this.data[idx + 1]! * inv);
    this.data[idx + 2] = Math.round(b * a + this.data[idx + 2]! * inv);
    this.data[idx + 3] = 255;
  }

  fillGradientY(top: [number, number, number], bottom: [number, number, number], y0 = 0, y1 = this.height): void {
    const startY = Math.max(0, Math.floor(y0));
    const endY = Math.min(this.height, Math.ceil(y1));
    const span = Math.max(1, endY - startY);
    for (let y = startY; y < endY; y += 1) {
      const t = (y - startY) / span;
      const r = Math.round(top[0] + (bottom[0] - top[0]) * t);
      const g = Math.round(top[1] + (bottom[1] - top[1]) * t);
      const b = Math.round(top[2] + (bottom[2] - top[2]) * t);
      for (let x = 0; x < this.width; x += 1) {
        const idx = (y * this.width + x) * 4;
        this.data[idx] = r;
        this.data[idx + 1] = g;
        this.data[idx + 2] = b;
        this.data[idx + 3] = 255;
      }
    }
  }

  fillRect(x: number, y: number, w: number, h: number, rgb: [number, number, number], alpha = 1): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.ceil(x + w));
    const y1 = Math.min(this.height, Math.ceil(y + h));
    for (let py = y0; py < y1; py += 1) {
      for (let px = x0; px < x1; px += 1) {
        this.blendPixel(px, py, rgb[0], rgb[1], rgb[2], alpha);
      }
    }
  }

  fillEllipse(cx: number, cy: number, rx: number, ry: number, rgb: [number, number, number], alpha = 1): void {
    if (rx <= 0 || ry <= 0) return;
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry));
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);
    for (let y = y0; y <= y1; y += 1) {
      const dy = y - cy;
      const dy2 = dy * dy * invRy2;
      for (let x = x0; x <= x1; x += 1) {
        const dx = x - cx;
        if (dx * dx * invRx2 + dy2 <= 1) {
          this.blendPixel(x, y, rgb[0], rgb[1], rgb[2], alpha);
        }
      }
    }
  }

  addRadialGlow(cx: number, cy: number, radius: number, rgb: [number, number, number], strength = 0.65): void {
    if (radius <= 0 || strength <= 0) return;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + radius));
    const invR = 1 / radius;
    for (let y = y0; y <= y1; y += 1) {
      const dy = (y - cy) * invR;
      for (let x = x0; x <= x1; x += 1) {
        const dx = (x - cx) * invR;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const falloff = Math.pow(1 - Math.sqrt(d2), 2.1) * strength;
        const idx = (y * this.width + x) * 4;
        this.data[idx] = Math.min(255, Math.round(this.data[idx]! + rgb[0] * falloff));
        this.data[idx + 1] = Math.min(255, Math.round(this.data[idx + 1]! + rgb[1] * falloff));
        this.data[idx + 2] = Math.min(255, Math.round(this.data[idx + 2]! + rgb[2] * falloff));
      }
    }
  }

  drawLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    thickness: number,
    rgb: [number, number, number],
    alpha = 1,
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    const r = Math.max(1, thickness / 2);
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const px = x0 + dx * t;
      const py = y0 + dy * t;
      this.fillEllipse(px, py, r, r, rgb, alpha);
    }
  }

  applyDimAndVignette(dimFactor: number, vignetteStrength = 0.34): void {
    const cx = this.width / 2;
    const cy = this.height / 2;
    const invMax = 1 / Math.hypot(cx, cy);
    for (let y = 0; y < this.height; y += 1) {
      const dy = y - cy;
      for (let x = 0; x < this.width; x += 1) {
        const dx = x - cx;
        const dist = Math.hypot(dx, dy) * invMax;
        const vig = 1 - Math.pow(dist, 2.2) * vignetteStrength;
        const factor = Math.max(0.05, dimFactor * vig);
        const idx = (y * this.width + x) * 4;
        this.data[idx] = Math.min(255, Math.round(this.data[idx]! * factor));
        this.data[idx + 1] = Math.min(255, Math.round(this.data[idx + 1]! * factor));
        this.data[idx + 2] = Math.min(255, Math.round(this.data[idx + 2]! * factor));
      }
    }
  }
}

function projectWorld(
  worldPos: [number, number, number],
  width: number,
  height: number,
  camZoom: number,
  panX: number,
  panY: number,
): { x: number; y: number; scale: number } {
  const depthScale = Math.max(0.45, Math.min(1.6, 1 / (1 + Math.max(-2.2, -worldPos[2] * 0.14))));
  const s = depthScale * camZoom;
  const x = width * 0.5 + (worldPos[0] - panX) * width * 0.18 * s;
  const horizonY = height * 0.58 + panY * height * 0.08;
  const y = horizonY - worldPos[1] * height * 0.14 * s + worldPos[2] * height * 0.032 * s;
  return { x, y, scale: s };
}

function drawDioramaBackground(
  canvas: SoftwareCanvas25D,
  shot: TimelineShot,
  themeBg: [number, number, number],
  themeFloor: [number, number, number],
  themeWall: [number, number, number],
  localSec: number,
): void {
  const { width: w, height: h } = canvas;
  const floorY = Math.round(h * 0.56);

  if (shot.layout === 'palace-hall') {
    canvas.fillGradientY([74, 52, 42], [116, 86, 62], 0, floorY);
    // Warm golden palace pilasters
    for (let i = 0; i < 6; i += 1) {
      const px = Math.round((i / 5) * w);
      canvas.fillRect(px - 18, 0, 36, floorY, [156, 124, 72], 0.45);
    }
    // Checkered marble floor
    canvas.fillGradientY([180, 174, 165], [120, 112, 104], floorY, h);
    const rows = 9;
    const cols = 8;
    for (let r = 0; r < rows; r += 1) {
      const y0 = floorY + (r / rows) * (h - floorY);
      const y1 = floorY + ((r + 1) / rows) * (h - floorY);
      for (let c = 0; c < cols; c += 1) {
        if ((r + c) % 2 === 0) {
          const x0 = (c / cols) * w;
          canvas.fillRect(x0, y0, w / cols + 1, y1 - y0 + 1, [44, 42, 48], 0.78);
        }
      }
    }
    // Royal red carpet down the center
    canvas.fillRect(w * 0.34, floorY, w * 0.32, h - floorY, [168, 28, 36], 0.92);
    canvas.fillRect(w * 0.34, floorY, 6, h - floorY, [235, 185, 70], 0.9);
    canvas.fillRect(w * 0.66 - 6, floorY, 6, h - floorY, [235, 185, 70], 0.9);
    return;
  }

  if (shot.layout === 'flyout-world' || shot.layout === 'power-street') {
    canvas.fillGradientY([10, 18, 42], [28, 46, 88], 0, floorY);
    // Bright full moon
    canvas.addRadialGlow(w * 0.76, h * 0.16, w * 0.24, [186, 224, 255], 0.55);
    canvas.fillEllipse(w * 0.76, h * 0.16, w * 0.08, w * 0.08, [242, 248, 255], 0.98);
    // Distant cozy illuminated village houses
    const houseSpecs = [
      { x: 0.08, bw: 0.22, bh: 0.17 },
      { x: 0.36, bw: 0.26, bh: 0.21 },
      { x: 0.7, bw: 0.24, bh: 0.18 },
    ];
    for (const hs of houseSpecs) {
      const hx = Math.round(hs.x * w);
      const hw = Math.round(hs.bw * w);
      const hh = Math.round(hs.bh * h);
      const hy = floorY - hh + 16;
      canvas.fillRect(hx, hy, hw, hh, [58, 48, 62], 0.96);
      // Warm glowing windows
      canvas.fillRect(hx + hw * 0.18, hy + hh * 0.28, hw * 0.24, hh * 0.24, [253, 224, 71], 0.95);
      canvas.fillRect(hx + hw * 0.58, hy + hh * 0.28, hw * 0.24, hh * 0.24, [251, 191, 36], 0.95);
      canvas.addRadialGlow(hx + hw * 0.5, hy + hh * 0.4, hw * 0.65, [251, 191, 36], 0.3);
    }
    // Cobblestone night street
    canvas.fillGradientY([42, 48, 64], [24, 28, 38], floorY, h);
    // Overhead utility wires
    for (const wy of [h * 0.26, h * 0.31]) {
      canvas.drawLine(0, wy, w, wy + Math.sin(localSec * 2) * 3, 2.5, [15, 20, 32], 0.9);
    }
    return;
  }

  if (shot.layout === 'royal-bedroom') {
    canvas.fillGradientY([112, 34, 88], [154, 48, 114], 0, floorY);
    for (let x = 0; x < w; x += Math.max(16, Math.round(w / 14))) {
      canvas.fillRect(x, 0, Math.round(w / 28), floorY, [186, 68, 138], 0.32);
    }
    canvas.fillGradientY([116, 74, 46], [76, 48, 28], floorY, h);
    return;
  }

  if (shot.layout === 'kitchen-room') {
    canvas.fillGradientY([208, 222, 226], [174, 194, 202], 0, floorY);
    canvas.fillGradientY([138, 128, 118], [92, 84, 78], floorY, h);
    return;
  }

  if (shot.layout === 'dresser-closeup') {
    canvas.fillGradientY([24, 34, 58], [46, 56, 78], 0, floorY);
    // Window with cool moonlight glow on left
    canvas.fillRect(w * 0.08, h * 0.09, w * 0.34, h * 0.34, [96, 152, 214], 0.78);
    canvas.addRadialGlow(w * 0.24, h * 0.24, w * 0.38, [147, 197, 253], 0.35);
    canvas.fillGradientY([114, 72, 44], [64, 38, 22], floorY, h);
    return;
  }

  // Default warm striped diorama-room / living-room / workshop
  const wallTop: [number, number, number] = [
    Math.min(255, themeWall[0] + 28),
    Math.min(255, themeWall[1] + 24),
    Math.min(255, themeWall[2] + 18),
  ];
  canvas.fillGradientY(wallTop, themeWall, 0, floorY);
  // Iconic warm vertical wallpaper stripes
  const stripeW = Math.max(18, Math.round(w / 14));
  for (let x = 0; x < w; x += stripeW * 2) {
    canvas.fillRect(x, 0, stripeW, floorY, [255, 240, 205], 0.14);
  }
  // Wooden baseboard wainscot
  canvas.fillRect(0, floorY - Math.round(h * 0.05), w, Math.round(h * 0.05), [98, 62, 36], 0.92);
  // Blue-curtained moonlit window on left wall
  const wx = Math.round(w * 0.08);
  const wy = Math.round(h * 0.12);
  const ww = Math.round(w * 0.26);
  const wh = Math.round(h * 0.25);
  canvas.fillRect(wx, wy, ww, wh, [42, 76, 128], 0.92);
  canvas.fillRect(wx - 6, wy - 6, ww + 12, 8, [92, 58, 34], 1);
  canvas.fillRect(wx - 4, wy, 14, wh, [54, 114, 178], 0.92);
  canvas.fillRect(wx + ww - 10, wy, 14, wh, [54, 114, 178], 0.92);

  // Warm plank wooden floor
  canvas.fillGradientY(themeFloor, themeBg, floorY, h);
  for (let py = floorY; py < h; py += Math.max(16, Math.round((h - floorY) / 10))) {
    canvas.fillRect(0, py, w, 2, [42, 24, 12], 0.35);
  }
}

function drawCutoutActor(
  canvas: SoftwareCanvas25D,
  style: string,
  emotion: string,
  x: number,
  y: number,
  scale: number,
  colorHex: string,
  localSec: number,
): void {
  const unit = Math.max(36, Math.round(canvas.width * 0.165 * scale));
  const white: [number, number, number] = [250, 250, 250];
  const ink: [number, number, number] = [18, 22, 30];
  const shirt = parseHexRgb(colorHex, [30, 78, 160]);
  const skin: [number, number, number] = [246, 201, 158];

  // Ground contact shadow
  canvas.fillEllipse(x, y + unit * 0.08, unit * 0.72, unit * 0.22, [10, 12, 18], 0.42);

  if (style === 'cat-cartoon') {
    const isShocked = emotion === 'electrocuted' || emotion === 'shocked';
    const fur: [number, number, number] = isShocked ? [148, 163, 184] : [132, 144, 160];
    // White sticker border
    canvas.fillEllipse(x, y - unit * 0.42, unit * 0.56, unit * 0.52, white, 0.96);
    canvas.fillEllipse(x, y - unit * 0.92, unit * 0.46, unit * 0.38, white, 0.96);
    // Body + Head
    canvas.fillEllipse(x, y - unit * 0.42, unit * 0.48, unit * 0.44, fur, 1);
    canvas.fillEllipse(x, y - unit * 0.92, unit * 0.38, unit * 0.31, fur, 1);
    // Eyes
    const eyeCol: [number, number, number] = isShocked ? [250, 204, 21] : [20, 24, 30];
    canvas.fillEllipse(x - unit * 0.14, y - unit * 0.94, unit * 0.07, unit * 0.07, eyeCol, 1);
    canvas.fillEllipse(x + unit * 0.14, y - unit * 0.94, unit * 0.07, unit * 0.07, eyeCol, 1);
    if (isShocked) {
      canvas.addRadialGlow(x, y - unit * 0.68, unit * 1.1, [125, 211, 252], 0.52);
    }
    return;
  }

  if (style === 'royal-guard') {
    const redCoat: [number, number, number] = [204, 32, 38];
    // Sticker halo
    canvas.fillRect(x - unit * 0.46, y - unit * 1.48, unit * 0.92, unit * 1.48, white, 0.94);
    canvas.fillEllipse(x, y - unit * 1.92, unit * 0.42, unit * 0.58, white, 0.94);
    // Red tunic & black trousers
    canvas.fillRect(x - unit * 0.36, y - unit * 0.62, unit * 0.72, unit * 0.62, [28, 32, 42], 1);
    canvas.fillRect(x - unit * 0.38, y - unit * 1.4, unit * 0.76, unit * 0.82, redCoat, 1);
    // White cross belts
    canvas.drawLine(x - unit * 0.3, y - unit * 1.35, x + unit * 0.3, y - unit * 0.64, Math.max(3, unit * 0.08), white);
    canvas.drawLine(x + unit * 0.3, y - unit * 1.35, x - unit * 0.3, y - unit * 0.64, Math.max(3, unit * 0.08), white);
    // Face + tall bearskin hat
    canvas.fillEllipse(x, y - unit * 1.64, unit * 0.26, unit * 0.24, skin, 1);
    canvas.fillEllipse(x, y - unit * 2.04, unit * 0.34, unit * 0.44, ink, 1);
    return;
  }

  // Default 2.5D Sticker Inventor / Host character with white die-cut outline
  const bob = Math.sin(localSec * 4) * unit * 0.03;
  const cy = y + bob;
  const armWave = Math.sin(localSec * 6.5) * unit * 0.14;
  // White sticker outline
  canvas.fillEllipse(x, cy - unit * 0.86, unit * 0.58, unit * 0.80, white, 0.96);
  canvas.fillEllipse(x, cy - unit * 1.84, unit * 0.56, unit * 0.54, white, 0.96);
  // Arms
  canvas.drawLine(x - unit * 0.38, cy - unit * 1.15, x - unit * 0.62, cy - unit * 0.65 + armWave, Math.max(4, unit * 0.1), ink);
  canvas.drawLine(x + unit * 0.38, cy - unit * 1.15, x + unit * 0.62, cy - unit * 0.65 - armWave, Math.max(4, unit * 0.1), ink);
  // Black ink border + torso + apron + red kerchief
  canvas.fillEllipse(x, cy - unit * 0.84, unit * 0.48, unit * 0.68, ink, 1);
  canvas.fillEllipse(x, cy - unit * 0.84, unit * 0.42, unit * 0.62, shirt, 1);
  canvas.fillRect(x - unit * 0.18, cy - unit * 1.15, unit * 0.36, unit * 0.62, [146, 64, 14], 1);
  canvas.fillEllipse(x, cy - unit * 1.28, unit * 0.2, unit * 0.13, [220, 38, 38], 1);
  // Head
  canvas.fillEllipse(x, cy - unit * 1.82, unit * 0.46, unit * 0.44, ink, 1);
  canvas.fillEllipse(x, cy - unit * 1.82, unit * 0.40, unit * 0.38, skin, 1);
  // Hair cap + ahoge strand (spiky when electrocuted)
  canvas.fillEllipse(x, cy - unit * 2.10, unit * 0.38, unit * 0.16, [69, 26, 3], 1);
  canvas.drawLine(x, cy - unit * 2.22, x + unit * 0.12, cy - unit * 2.42, Math.max(3, unit * 0.05), ink);
  if (emotion === 'electrocuted' || emotion === 'shocked') {
    for (let i = 0; i < 8; i += 1) {
      const a = -Math.PI + (i / 7) * Math.PI;
      canvas.drawLine(
        x + Math.cos(a) * unit * 0.38,
        cy - unit * 1.9 + Math.sin(a) * unit * 0.38,
        x + Math.cos(a) * unit * 0.82,
        cy - unit * 1.9 + Math.sin(a) * unit * 0.82,
        Math.max(3, unit * 0.08),
        [58, 36, 22],
      );
    }
    canvas.addRadialGlow(x, cy - unit * 1.6, unit * 1.35, [125, 211, 252], 0.48);
  }
  // Expressive Eyes (sclera + pupil + brow) + Mouth
  if (emotion === 'calm' || emotion === 'happy') {
    canvas.drawLine(x - unit * 0.22, cy - unit * 1.82, x - unit * 0.07, cy - unit * 1.82, Math.max(3, unit * 0.06), ink);
    canvas.drawLine(x + unit * 0.07, cy - unit * 1.82, x + unit * 0.22, cy - unit * 1.82, Math.max(3, unit * 0.06), ink);
  } else {
    canvas.fillEllipse(x - unit * 0.14, cy - unit * 1.84, unit * 0.11, unit * 0.10, white, 1);
    canvas.fillEllipse(x + unit * 0.14, cy - unit * 1.84, unit * 0.11, unit * 0.10, white, 1);
    canvas.fillEllipse(x - unit * 0.14, cy - unit * 1.84, unit * 0.048, unit * 0.05, ink, 1);
    canvas.fillEllipse(x + unit * 0.14, cy - unit * 1.84, unit * 0.048, unit * 0.05, ink, 1);
    canvas.drawLine(x - unit * 0.24, cy - unit * 1.98, x - unit * 0.06, cy - unit * 1.94, Math.max(3, unit * 0.055), ink);
    canvas.drawLine(x + unit * 0.24, cy - unit * 1.98, x + unit * 0.06, cy - unit * 1.94, Math.max(3, unit * 0.055), ink);
  }
  const mouthOpen = 0.05 + 0.05 * Math.abs(Math.sin(localSec * 11));
  canvas.fillEllipse(x, cy - unit * 1.56, unit * 0.085, unit * mouthOpen, [127, 29, 29], 1);
}

function drawProceduralProp25D(
  canvas: SoftwareCanvas25D,
  model: string,
  x: number,
  y: number,
  scale: number,
  emissiveColor: string | undefined,
  emissiveIntensity: number,
): void {
  const unit = Math.max(16, Math.round(canvas.width * 0.072 * scale));
  const glowRgb = parseHexRgb(emissiveColor ?? '#FFB703', [255, 183, 3]);

  if (model === 'rug') {
    canvas.fillRect(x - unit * 2.4, y - unit * 0.28, unit * 4.8, unit * 0.56, [153, 27, 27], 0.92);
    canvas.fillRect(x - unit * 2.2, y - unit * 0.2, unit * 4.4, unit * 0.4, [245, 158, 11], 0.35);
    return;
  }

  if (model === 'workbench' || model === 'dresser') {
    canvas.fillRect(x - unit * 1.65, y - unit * 0.95, unit * 3.3, unit * 0.95, [122, 82, 54], 0.96);
    canvas.fillRect(x - unit * 1.72, y - unit * 1.05, unit * 3.44, unit * 0.16, [152, 104, 68], 1);
    return;
  }

  if (model === 'amber-stone') {
    canvas.addRadialGlow(x, y - unit * 0.25, unit * 1.6, glowRgb, Math.min(0.9, 0.35 + emissiveIntensity * 0.18));
    canvas.fillEllipse(x, y - unit * 0.25, unit * 0.34, unit * 0.28, [245, 158, 11], 1);
    canvas.fillEllipse(x - unit * 0.08, y - unit * 0.32, unit * 0.14, unit * 0.12, [254, 240, 138], 0.9);
    return;
  }

  if (model === 'sulfur-globe') {
    canvas.fillRect(x - unit * 0.65, y - unit * 0.14, unit * 1.3, unit * 0.14, [110, 71, 43], 1);
    canvas.addRadialGlow(x, y - unit * 0.68, unit * 1.4, [250, 204, 21], 0.48);
    canvas.fillEllipse(x, y - unit * 0.68, unit * 0.44, unit * 0.44, [250, 204, 21], 1);
    return;
  }

  if (model === 'leyden-jar' || model === 'glow-flask') {
    if (emissiveIntensity > 0.1) {
      canvas.addRadialGlow(x, y - unit * 0.52, unit * 1.9, glowRgb, Math.min(0.95, 0.3 + emissiveIntensity * 0.2));
    }
    canvas.fillRect(x - unit * 0.32, y - unit * 0.78, unit * 0.64, unit * 0.78, [186, 230, 253], 0.65);
    canvas.fillRect(x - unit * 0.3, y - unit * 0.38, unit * 0.6, unit * 0.38, [180, 185, 194], 0.94);
    canvas.fillEllipse(x, y - unit * 1.05, unit * 0.12, unit * 0.12, [224, 172, 88], 1);
    return;
  }

  if (model === 'voltaic-pile') {
    for (let i = 0; i < 7; i += 1) {
      const col: [number, number, number] = i % 2 === 0 ? [217, 119, 54] : [148, 163, 184];
      canvas.fillRect(x - unit * 0.34, y - unit * (0.14 + i * 0.12), unit * 0.68, unit * 0.1, col, 1);
    }
    canvas.addRadialGlow(x + unit * 0.28, y - unit * 0.55, unit * 1.3, glowRgb, 0.5);
    return;
  }

  if (model === 'steam-engine') {
    canvas.fillRect(x - unit * 0.95, y - unit * 0.72, unit * 1.35, unit * 0.58, [217, 155, 56], 1);
    canvas.fillRect(x - unit * 0.78, y - unit * 1.38, unit * 0.22, unit * 0.68, [31, 41, 55], 1);
    canvas.fillEllipse(x + unit * 0.55, y - unit * 0.52, unit * 0.42, unit * 0.42, [185, 28, 28], 1);
    canvas.addRadialGlow(x - unit * 0.65, y - unit * 0.3, unit * 1.1, [249, 115, 22], 0.55);
    return;
  }

  if (model === 'power-pole') {
    canvas.fillRect(x - unit * 0.12, y - unit * 3.2, unit * 0.24, unit * 3.2, [90, 62, 43], 1);
    canvas.fillRect(x - unit * 1.1, y - unit * 2.85, unit * 2.2, unit * 0.14, [90, 62, 43], 1);
    return;
  }

  if (model === 'hanging-bulb' || model === 'table-lamp' || model === 'desk-lamp') {
    canvas.addRadialGlow(x, y - unit * 0.35, unit * 2.4, glowRgb, Math.min(0.95, 0.4 + emissiveIntensity * 0.18));
    canvas.fillEllipse(x, y - unit * 0.35, unit * 0.24, unit * 0.24, [255, 251, 235], 1);
    return;
  }

  if (model === 'royal-bed') {
    canvas.fillRect(x - unit * 1.6, y - unit * 1.2, unit * 3.2, unit * 0.85, [90, 50, 31], 1);
    canvas.fillRect(x - unit * 1.5, y - unit * 0.62, unit * 3.0, unit * 0.62, [157, 23, 77], 1);
    return;
  }

  // Generic crisp prop box + optional glow
  if (emissiveIntensity > 0) {
    canvas.addRadialGlow(x, y - unit * 0.45, unit * 1.4, glowRgb, 0.48);
  }
  canvas.fillRect(x - unit * 0.48, y - unit * 0.85, unit * 0.96, unit * 0.85, [100, 116, 139], 0.95);
}

export function buildAssSubtitles(timeline: Timeline, script: Script): string {
  const style = timeline.subtitleStyle ?? script.subtitleStyle;
  const uppercase = style?.uppercase ?? true;
  const isPortrait = timeline.aspectRatio === '9:16';
  const fontSize = isPortrait ? Math.round(timeline.width * 0.056) : Math.round(timeline.width * 0.042);
  const marginV = isPortrait ? Math.round(timeline.height * 0.28) : Math.round(timeline.height * 0.08);
  const outlinePx = Math.max(3, Math.round(timeline.width * 0.0045));
  const rawFont = style?.font?.trim();
  const fontName = rawFont && rawFont !== 'Be Vietnam Pro' ? rawFont : 'Arial';

  const fmtTime = (ms: number): string => {
    const clamped = Math.max(0, Math.round(ms));
    const h = Math.floor(clamped / 3600000);
    const m = Math.floor((clamped % 3600000) / 60000);
    const s = Math.floor((clamped % 60000) / 1000);
    const cs = Math.floor((clamped % 1000) / 10);
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const lines: string[] = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${timeline.width}`,
    `PlayResY: ${timeline.height}`,
    'WrapStyle: 2',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,${fontName},${fontSize},&H0047E0FD,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,${outlinePx},2,2,48,48,${marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  for (const shot of timeline.shots) {
    for (const line of shot.lines) {
      const phrases = groupWordsIntoPhrases(line.words, isPortrait ? 3 : 5);
      for (const phrase of phrases) {
        const karaokeTokens = phrase.words
          .map((w) => {
            const clean = (uppercase ? w.word.toUpperCase() : w.word)
              .replace(/\r?\n/g, ' ')
              .replace(/\\N/gi, ' ')
              .replace(/[{}]/g, '')
              .trim();
            if (!clean) return '';
            const cs = Math.max(5, Math.round((w.endMs - w.startMs) / 10));
            return `{\\kf${cs}}${clean}`;
          })
          .filter(Boolean)
          .join(' ');
        if (karaokeTokens) {
          lines.push(`Dialogue: 0,${fmtTime(phrase.startMs)},${fmtTime(phrase.endMs)},Default,,0,0,0,,${karaokeTokens}`);
        }
      }
    }
  }

  return `${lines.join('\n')}\n`;
}

export { renderStage3DWithHeadlessBrowser } from './headlessChrome.js';

export interface RenderFramesToMp4Options {
  frameDataUrls: string[];
  fps: number;
  width: number;
  height: number;
  outMp4Path: string;
  audioSourcePath?: string;
  durationSec?: number;
}

/**
 * Encodes browser-rendered WebGL2 JPEG/PNG frame data URLs into an H.264/AAC MP4.
 */
export async function renderFramesToMp4(options: RenderFramesToMp4Options): Promise<{
  mp4Path: string;
  frameCount: number;
}> {
  if (options.frameDataUrls.length === 0) {
    throw new Error('Không có frame nào để xuất MP4.');
  }
  const outDir = path.dirname(options.outMp4Path);
  const tmpDir = path.join(outDir, `_frames_${Date.now()}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    for (let i = 0; i < options.frameDataUrls.length; i += 1) {
      const dataUrl = options.frameDataUrls[i]!;
      const commaIdx = dataUrl.indexOf(',');
      const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      const buf = Buffer.from(b64, 'base64');
      const ext = dataUrl.includes('image/png') ? 'png' : 'jpg';
      fs.writeFileSync(path.join(tmpDir, `frame_${String(i + 1).padStart(5, '0')}.${ext}`), buf);
    }

    const firstExt = options.frameDataUrls[0]!.includes('image/png') ? 'png' : 'jpg';
    const args: string[] = [
      '-y',
      '-framerate',
      String(Math.max(1, options.fps)),
      '-i',
      path.join(tmpDir, `frame_%05d.${firstExt}`),
    ];

    const hasAudio = Boolean(options.audioSourcePath && fs.existsSync(options.audioSourcePath));
    if (hasAudio && options.audioSourcePath) {
      args.push('-i', options.audioSourcePath, '-map', '0:v:0', '-map', '1:a:0?');
    } else {
      args.push(
        '-f',
        'lavfi',
        '-i',
        'anullsrc=channel_layout=stereo:sample_rate=44100',
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
      );
    }

    args.push(
      '-vf',
      `scale=${options.width}:${options.height}:force_original_aspect_ratio=decrease,pad=${options.width}:${options.height}:(ow-iw)/2:(oh-ih)/2,format=yuv420p`,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-shortest',
      '-movflags',
      '+faststart',
      options.outMp4Path,
    );

    await execFileAsync(getFfmpegBin(), args, { maxBuffer: 1024 * 1024 * 16 });
    return { mp4Path: options.outMp4Path, frameCount: options.frameDataUrls.length };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export interface RenderHeadlessMp4Options {
  script: Script;
  characters: Character[];
  timeline: Timeline;
  outMp4Path: string;
  renderWidth?: number;
  renderHeight?: number;
  renderFps?: number;
  audioSourcePath?: string;
}

/**
 * Deterministic server-side 2.5D Diorama MP4 renderer (no browser or AI required).
 * Rasterizes every shot's 2.5D scene, cutout actors, glowing props, VFX, transitions,
 * burns uppercase bold ASS subtitles, and muxes audio into H.264/AAC MP4.
 */
export async function renderTimelineHeadlessMp4(options: RenderHeadlessMp4Options): Promise<{
  mp4Path: string;
  width: number;
  height: number;
  fps: number;
  durationSec: number;
}> {
  const { script, characters, timeline, outMp4Path } = options;
  const width = options.renderWidth ?? (timeline.aspectRatio === '9:16' ? 540 : timeline.aspectRatio === '1:1' ? 540 : 960);
  const height = options.renderHeight ?? (timeline.aspectRatio === '9:16' ? 960 : timeline.aspectRatio === '1:1' ? 540 : 540);
  const fps = options.renderFps ?? 15;
  const durationSec = Math.max(1, timeline.totalDurationMs / 1000);
  const totalRenderFrames = Math.max(1, Math.round(durationSec * fps));

  const outDir = path.dirname(outMp4Path);
  fs.mkdirSync(outDir, { recursive: true });
  const assPath = path.join(outDir, `_captions_${Date.now()}.ass`);
  const assContent = buildAssSubtitles(
    { ...timeline, width, height },
    script,
  );
  fs.writeFileSync(assPath, assContent, 'utf8');

  const theme = getThemePack(script.theme || timeline.theme || 'warm-diorama');
  const themeBg = parseHexRgb(theme.colors.background, [22, 18, 16]);
  const themeFloor = parseHexRgb(theme.colors.floor, [120, 78, 46]);
  const themeWall = parseHexRgb(theme.colors.wall, [196, 174, 140]);
  const charById = new Map(characters.map((c) => [c.id, c]));

  const hasAudio = Boolean(options.audioSourcePath && fs.existsSync(options.audioSourcePath));
  const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

  const ffmpegArgs: string[] = [
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${width}x${height}`,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
  ];

  if (hasAudio && options.audioSourcePath) {
    ffmpegArgs.push('-i', options.audioSourcePath, '-map', '0:v:0', '-map', '1:a:0?');
  } else {
    ffmpegArgs.push(
      '-f',
      'lavfi',
      '-i',
      `anullsrc=channel_layout=stereo:sample_rate=44100`,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
    );
  }

  ffmpegArgs.push(
    '-vf',
    script.captionsEnabled ? `ass='${escapedAss}',format=yuv420p` : 'format=yuv420p',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '21',
    '-r',
    String(timeline.fps || 30),
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-t',
    durationSec.toFixed(3),
    '-movflags',
    '+faststart',
    outMp4Path,
  );

  const canvas = new SoftwareCanvas25D(width, height);

  try {
    await new Promise<void>((resolve, reject) => {
      const proc = spawn(getFfmpegBin(), ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      let stderr = '';
      let aborted = false;
      proc.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString('utf8');
      });
      proc.stdin.on('error', () => {
        aborted = true;
      });
      proc.on('error', (err) => {
        aborted = true;
        reject(err);
      });
      proc.on('close', (code) => {
        aborted = true;
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg render thất bại (code ${code}): ${stderr.slice(-400)}`));
      });

      const writeAllFrames = async () => {
        for (let rf = 0; rf < totalRenderFrames; rf += 1) {
          if (aborted || proc.killed || proc.exitCode !== null) break;
          const ms = Math.round((rf / fps) * 1000);
          const tFrame = Math.min(timeline.totalFrames - 1, Math.round((ms * timeline.fps) / 1000));
          const shot =
            timeline.shots.find((s) => tFrame >= s.startFrame && tFrame < s.endFrame) ??
            timeline.shots[timeline.shots.length - 1]!;
          const localSec = Math.max(0, (ms - shot.startMs) / 1000);
          const shotDurSec = Math.max(0.2, (shot.endMs - shot.startMs) / 1000);
          const progress = Math.min(1, localSec / shotDurSec);

          // Camera motion approximation
          const move = shot.cameraRig?.preset ?? 'static';
          const camZoom =
            move === 'push-in' || move === 'zoom-in' || move === 'zoom-to-prop'
              ? 1 + progress * 0.16
              : move === 'pull-out' || move === 'zoom-out' || move === 'crane-out' || move === 'flyout'
                ? 1.14 - progress * 0.22
                : 1.0;
          const panX =
            move === 'pan-right'
              ? (progress - 0.5) * 0.65
              : move === 'pan-left'
                ? (0.5 - progress) * 0.65
                : 0;
          const panY = move === 'dolly-up' ? progress * 0.25 : 0;

          drawDioramaBackground(canvas, shot, themeBg, themeFloor, themeWall, localSec);

          // Draw props back-to-front by Z
          const sortedProps = [...shot.props].sort((a, b) => a.position[2] - b.position[2]);
          for (const prop of sortedProps) {
            const ov =
              shot.animations.length > 0
                ? evaluateTargetAnimations(shot.animations, 'prop', prop.id, localSec)
                : {};
            const pos = ov.position ?? prop.position;
            const proj = projectWorld(pos, width, height, camZoom, panX, panY);
            drawProceduralProp25D(
              canvas,
              prop.model,
              proj.x,
              proj.y,
              (ov.scale ?? prop.scale) * proj.scale,
              prop.emissiveColor,
              ov.emissiveIntensity ?? prop.emissiveIntensity,
            );
          }

          // Draw cutout actors back-to-front by Z
          const sortedActors = [...shot.actors].sort((a, b) => a.position[2] - b.position[2]);
          for (const actor of sortedActors) {
            const ov =
              shot.animations.length > 0
                ? evaluateTargetAnimations(shot.animations, 'actor', actor.id, localSec)
                : {};
            const pos = ov.position ?? actor.position;
            const charObj = charById.get(actor.characterId);
            const proj = projectWorld(pos, width, height, camZoom, panX, panY);
            drawCutoutActor(
              canvas,
              charObj?.style ?? 'bean-cartoon',
              ov.emotion ?? actor.emotion,
              proj.x,
              proj.y,
              (ov.scale ?? actor.scale) * proj.scale,
              charObj?.appearance.shirtColor ?? '#3B82F6',
              localSec,
            );
          }

          // Draw VFX overlays (electric sparks, AC wave, hum rings, wire glow, steam puffs, glow aura)
          const localFrame = Math.max(0, tFrame - shot.startFrame);
          for (const fx of shot.vfx) {
            if (localFrame < fx.startFrame || localFrame > fx.endFrame) continue;
            const pFrom = projectWorld(fx.from, width, height, camZoom, panX, panY);
            const pTo = projectWorld(fx.to, width, height, camZoom, panX, panY);
            const col = parseHexRgb(fx.color, [125, 211, 252]);
            if (fx.type === 'electric-spark' || fx.type === 'shock-flash') {
              const flash = 0.55 + 0.45 * Math.abs(Math.sin(localSec * 16));
              canvas.addRadialGlow(pFrom.x, pFrom.y, width * 0.14 * Math.min(2.2, fx.intensity * 0.6), col, 0.48 * flash);
              canvas.drawLine(pFrom.x, pFrom.y, pTo.x, pTo.y, 4, col, 0.85 * flash);
              canvas.drawLine(pFrom.x, pFrom.y, pTo.x, pTo.y, 2, [255, 255, 255], 0.9 * flash);
            } else if (fx.type === 'ac-wave') {
              const swing = Math.sin(localSec * 5.2) * width * 0.1;
              const midX = (pFrom.x + pTo.x) / 2;
              const midY = (pFrom.y + pTo.y) / 2;
              for (let c = -2; c <= 2; c += 1) {
                const cx = midX + c * width * 0.09 + swing;
                canvas.drawLine(cx - 10, midY - 10, cx + 10, midY, 4, col, 0.9);
                canvas.drawLine(cx + 10, midY, cx - 10, midY + 10, 4, col, 0.9);
              }
            } else if (fx.type === 'cable-pulse' || fx.type === 'wire-glow') {
              canvas.drawLine(pFrom.x, pFrom.y, pTo.x, pTo.y, 6, col, 0.55);
              const tPulse = (localSec * 1.4) % 1;
              const px = pFrom.x + (pTo.x - pFrom.x) * tPulse;
              const py = pFrom.y + (pTo.y - pFrom.y) * tPulse;
              canvas.addRadialGlow(px, py, width * 0.09, col, 0.72);
            } else if (fx.type === 'steam-puff') {
              for (let s = 0; s < 3; s += 1) {
                const rise = ((localSec * 0.7 + s * 0.33) % 1) * height * 0.12;
                canvas.fillEllipse(pFrom.x + Math.sin(localSec * 2 + s) * 14, pFrom.y - rise, 18 + s * 5, 14 + s * 4, [235, 240, 246], 0.45);
              }
            } else if (fx.type === 'hum-rings' || fx.type === 'glow-aura' || fx.type === 'particles') {
              const pulse = 0.7 + 0.3 * Math.sin(localSec * 6);
              canvas.addRadialGlow(pFrom.x, pFrom.y, width * 0.18 * Math.min(2, fx.intensity * 0.6) * pulse, col, 0.45);
            }
          }

          // Apply lighting dim (clamped so scenes stay readable) + transition fade + cinematic vignette
          let dim = Math.max(0.84, shot.lightingOverride?.dimFactor ?? 1.0);
          if (shot.startFrame > 0 && shot.transition && shot.transition !== 'cut') {
            const tDur = (shot.transitionDurationMs ?? 250) / 1000;
            if (localSec < tDur) {
              dim *= 0.25 + 0.75 * (localSec / Math.max(0.05, tDur));
            }
          }
          canvas.applyDimAndVignette(dim, 0.22);

          if (aborted || proc.killed || proc.exitCode !== null) break;
          const ok = proc.stdin.write(Buffer.from(canvas.data.buffer));
          if (!ok) {
            await new Promise<void>((drainResolve) => proc.stdin.once('drain', drainResolve));
          }
        }
        if (!aborted && !proc.stdin.writableEnded) {
          proc.stdin.end();
        }
      };

      writeAllFrames().catch((err) => {
        proc.kill();
        reject(err);
      });
    });

    return {
      mp4Path: outMp4Path,
      width,
      height,
      fps: timeline.fps || 30,
      durationSec,
    };
  } finally {
    if (fs.existsSync(assPath)) {
      fs.rmSync(assPath, { force: true });
    }
  }
}
