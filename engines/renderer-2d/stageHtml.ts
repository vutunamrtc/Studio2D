import type { Character, Script, Timeline } from '../../packages/core/index.js';
import { BACKGROUND_RENDERER_JS } from './backgrounds2d.js';
import { CHARACTER_RENDERER_JS } from './characters2d.js';

export interface StageRenderPayload {
  script: Script;
  characters: Character[];
  timeline: Timeline;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildStageHtml(payload: StageRenderPayload, options: { initialMs?: number; fontBaseUrl?: string } = {}): string {
  const { timeline, script, characters } = payload;
  const fontBase = options.fontBaseUrl ?? '/assets/fonts';
  const safeJson = JSON.stringify({ script, characters, timeline }).replace(/</g, '\\u003c');
  const title = escapeHtml(script.title);

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <link rel="stylesheet" href="${fontBase}/fonts.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${timeline.width}px;
      height: ${timeline.height}px;
      overflow: hidden;
      background: #090d16;
      font-family: 'Be Vietnam Pro', system-ui, sans-serif;
    }
    #stage {
      position: relative;
      width: ${timeline.width}px;
      height: ${timeline.height}px;
      overflow: hidden;
      background: #090d16;
    }
    #world {
      position: absolute;
      inset: 0;
      transform-origin: center center;
      will-change: transform;
    }
    #bg-layer, #actors-layer, #fg-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    #bg-image {
      position: absolute;
      left: -8%;
      top: -8%;
      width: 116%;
      height: 116%;
      object-fit: cover;
      will-change: transform;
    }
    #vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 45%, transparent 52%, rgba(0, 0, 0, 0.56) 100%);
      pointer-events: none;
      z-index: 25;
    }
    #caption-wrap {
      position: absolute;
      left: ${timeline.width > timeline.height ? '12%' : '8%'};
      right: ${timeline.width > timeline.height ? '12%' : '8%'};
      bottom: ${timeline.width > timeline.height ? '8%' : '22%'};
      text-align: center;
      z-index: 30;
      pointer-events: none;
    }
    #caption-text {
      display: inline-block;
      color: #ffffff;
      font-weight: 800;
      font-size: ${timeline.width > timeline.height ? 48 : 50}px;
      line-height: 1.22;
      letter-spacing: -0.01em;
      text-shadow:
        -4px -4px 0 #0b0e14,
         4px -4px 0 #0b0e14,
        -4px  4px 0 #0b0e14,
         4px  4px 0 #0b0e14,
         0px  5px 12px rgba(0,0,0,0.85);
    }
    #shot-hud {
      position: absolute;
      left: 28px;
      top: ${timeline.width > timeline.height ? 28 : 64}px;
      padding: 6px 14px;
      border-radius: 10px;
      background: rgba(15, 23, 42, 0.72);
      border: 2px solid rgba(56, 189, 248, 0.65);
      color: #f8fafc;
      font-family: 'JetBrains Mono', monospace;
      font-size: 20px;
      font-weight: 700;
      z-index: 40;
    }
  </style>
</head>
<body>
  <div id="stage">
    <div id="world">
      <div id="bg-layer"></div>
      <div id="actors-layer"></div>
      <div id="fg-layer"></div>
    </div>
    <div id="vignette"></div>
    <div id="caption-wrap"><span id="caption-text"></span></div>
    <div id="shot-hud">SH001</div>
  </div>

  <script>
    const DATA = ${safeJson};
    const W = DATA.timeline.width;
    const H = DATA.timeline.height;
    const IS_LANDSCAPE = W > H;
    const CHAR_MAP = new Map(DATA.characters.map((c) => [c.id, c]));

    ${BACKGROUND_RENDERER_JS}
    ${CHARACTER_RENDERER_JS}

    function renderAtMs(ms) {
      const clamped = Math.max(0, Math.min(ms, DATA.timeline.totalDurationMs - 1));
      const tShot = DATA.timeline.shots.find((s) => clamped >= s.startMs && clamped < s.endMs) || DATA.timeline.shots[DATA.timeline.shots.length - 1];
      const shot = DATA.script.shots[tShot.index] || DATA.script.shots[0];
      const localMs = clamped - tShot.startMs;
      const progress = tShot.durationMs > 0 ? Math.min(1, localMs / tShot.durationMs) : 0;

      const sizeScale = shot.shotSize === 'close-up' ? 1.24 : shot.shotSize === 'medium' ? 1.10 : 1.0;
      let camScale = sizeScale;
      let camX = 0;
      if (shot.camera === 'zoom-in') camScale = sizeScale + progress * 0.08;
      else if (shot.camera === 'zoom-out') camScale = sizeScale + 0.08 - progress * 0.08;
      else if (shot.camera === 'pan-left') camX = 36 - progress * 72;
      else if (shot.camera === 'pan-right') camX = -36 + progress * 72;
      document.getElementById('world').style.transform = \`translate(\${camX.toFixed(1)}px, 0px) scale(\${camScale.toFixed(4)})\`;

      const bgLayer = document.getElementById('bg-layer');
      if (shot.background && shot.background.kind === 'image-parallax' && shot.background.imagePath) {
        bgLayer.innerHTML = \`<img id="bg-image" src="\${shot.background.imagePath}" style="transform: translate(\${(camX * 0.4).toFixed(1)}px, 0) scale(1.04);" />\`;
      } else {
        bgLayer.innerHTML = buildSvgBackground(shot.background ? shot.background.presetId : 'room', camX, W, H);
      }

      const activeLine = tShot.lines.find((l) => clamped >= l.startMs && clamped < l.endMs) || null;
      const actorsLayer = document.getElementById('actors-layer');
      const count = (shot.characters || []).length;
      const slotMap = { left: Math.round(W * 0.30), center: Math.round(W * 0.50), right: Math.round(W * 0.70) };
      const groundY = shot.foregroundDesk
        ? Math.round(H * (IS_LANDSCAPE ? 0.74 : 0.68))
        : Math.round(H * (IS_LANDSCAPE ? 0.78 : 0.73));

      actorsLayer.innerHTML = (shot.characters || []).map((pl) => {
        const charObj = CHAR_MAP.get(pl.characterId);
        if (!charObj) return '';
        const isSpeaking = Boolean(activeLine && activeLine.speaker === pl.characterId);
        let mouthOpen = 0;
        if (isSpeaking && activeLine) {
          if (activeLine.envelope && activeLine.envelope.length > 0) {
            const idx = Math.min(activeLine.envelope.length - 1, Math.floor((clamped - activeLine.startMs) / activeLine.envelopeWindowMs));
            mouthOpen = activeLine.envelope[Math.max(0, idx)] || 0;
          } else {
            mouthOpen = 0.35 + 0.5 * Math.abs(Math.sin(clamped / 85));
          }
        }
        const emotion = isSpeaking && activeLine ? activeLine.emotion : pl.initialEmotion;
        const x = slotMap[pl.slot] || Math.round(W * 0.5);
        const baseScale = IS_LANDSCAPE ? 1.15 : (count <= 1 ? 1.78 : 1.44);
        const scale = (pl.scale || 1) * baseScale;
        const flip = pl.facing === 'left' ? -1 : 1;

        const inner = charObj.style === 'png-sprite' && charObj.spriteMap
          ? \`<img src="\${charObj.spriteMap[emotion] || charObj.spriteMap.idle || ''}" style="height:460px;object-fit:contain;" />\`
          : buildCharacterSvg(charObj, { isSpeaking, mouthOpen, emotion, timeMs: clamped });

        return \`<div style="position:absolute;left:\${x}px;top:\${groundY}px;transform:translate(-50%,-82%) scale(\${(scale * flip).toFixed(3)}, \${scale.toFixed(3)});">\${inner}</div>\`;
      }).join('');

      document.getElementById('fg-layer').innerHTML = buildForegroundLayer(shot, camX, W, H);
      document.getElementById('caption-text').textContent = (DATA.script.captionsEnabled && activeLine) ? activeLine.text : '';
      document.getElementById('shot-hud').textContent = tShot.id;
    }

    window.__SEEK_MS__ = renderAtMs;
    renderAtMs(${options.initialMs ?? 0});
  </script>
</body>
</html>`;
}
