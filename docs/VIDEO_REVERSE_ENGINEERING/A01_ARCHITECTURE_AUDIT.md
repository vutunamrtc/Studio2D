# A01 — Studio2D Architecture Audit

## 1. Repository Overview

Studio2D (`studio-2d`) is a TypeScript monorepo combining a React + Vite SPA studio interface, an Express backend server, a Three.js 2.5D Diorama WebGL2 rendering engine, a legacy 2D HTML/SVG renderer, a Vietnamese TTS/audio toolchain, and a Zod-validated timeline contract.

## 2. Discovered Capabilities by Subsystem

### 2.1 Frontend Architecture (`apps/studio/web/`)
- **Stack**: React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`.
- **Entry**: `apps/studio/web/index.html`, `src/main.tsx`, `src/App.tsx`.
- **Current Views**:
  - `Sân khấu` (2.5D Three.js stage + legacy 2D iframe fallback + collapsible bottom transport dock).
  - `Kịch bản .md` (Markdown script editor with sample presets and `.md` upload).
  - `Contact Sheet` (frame-grab grid + automated Critic Gate checks).
  - `Timeline JSON` (Zod contract viewer + CLI export commands).
- **Audio Preview**: `src/audioDucking.ts` procedural Web Audio API player with speech-aware ducking.

### 2.2 Backend Architecture (`apps/studio/server/`)
- **Stack**: Express 4 running under `tsx apps/studio/server/index.ts` on port `3000`, mounting Vite middleware in development and `dist/web` in production.
- **Existing APIs**:
  - `GET /api/health` — checks FFmpeg availability and local VieNeu-TTS health.
  - `GET /api/themes` — lists built-in 2.5D theme packs.
  - `POST /api/compile-md` — compiles Markdown script to `{ script, characters, timeline, srt, critic }`.
  - `POST /api/critic` — runs Critic Gate validation.
  - `POST /api/preview-html` — renders legacy 2D HTML stage.
  - `POST /api/tts/synthesize-script` — calls local VieNeu-TTS service and computes RMS envelopes.
- **Concurrency Guard**: `renderJobManager.ts` manages concurrent export slots (`MAX_CONCURRENT_EXPORTS`).

### 2.3 Core Data Contract (`packages/core/`)
- `schemas.ts`: Strict Zod schemas for `Character`, `Actor3D`, `Prop3D`, `VfxEvent`, `CameraRig`, `Shot`, `Script`, `Timeline`, `ThemePack`, `Project`, `CriticReport`.
- `timeline.ts`: Deterministic `buildTimeline()` converting scripts + optional WAV audio metadata into frame-indexed `TimelineShot`s and `buildSrt()`.
- `visemes.ts`: Vietnamese syllable-to-viseme mapper (`A`, `O`, `E`, `U`, `M`, `REST`) and word-caption phrase grouper.
- `themes.ts`: 4 theme packs (`science-lab`, `modern-office`, `night-workshop`, `minimalist-stage`).
- `prng.ts`: Deterministic pseudo-random generator.

### 2.4 Director & Critic (`packages/director/`, `packages/critic/`)
- `mdParser.ts`: Parses YAML frontmatter + `## Scene` blocks into `Script` and `Character[]`.
- `critic/index.ts`: Automated QA gate checking Zod schema, 9:16 safe zone, caption density, audio sync, actor spacing, and WebGL health.

### 2.5 2.5D & 2D Rendering Engines (`apps/remotion-studio/`, `engines/renderer-2d/`)
- **2.5D Stage (`Stage3D.tsx`)**: Three.js WebGL2 renderer with `RoomEnvironment` PMREM reflections, 3-point lighting, `EffectComposer` + `UnrealBloomPass` + `VignetteShader`, software-WebGL detection and frame pacing.
- **Characters (`CharacterActor.ts`)**: 2D Canvas-drawn characters rendered as cylindrical-billboarded 3D planes with a custom GLSL white sticker outline shader, cel shading, contact shadow disc, spring squash-and-stretch, and 6-viseme lip-sync.
- **Props (`PropItem.ts`)**: Composite multi-part procedural Three.js props (`workbench`, `tesla-coil`, `glow-flask`, `desk-lamp`, `copper-spool`, `monitor`, `bookshelf`, `plant`, `battery-pack`, `chart-tower`).
- **Layouts (`LayoutScenes.ts`)**: 4 3D environments (`diorama-room`, `flyout-world`, `split-compare`, `infographic-stage`).
- **Camera (`CameraRig.ts`)**: Deterministic frame-based camera controller (`static`, `push-in`, `pull-out`, `pan-left`, `pan-right`, `flyout` via `CatmullRomCurve3`, `shake`).
- **VFX (`VfxLayer.ts`)**: Frame-deterministic `electric-spark`, `cable-pulse`, `particles`.
- **Captions (`WordCaptions.tsx`)**: Dynamic word-by-word pop-in subtitles with thick black outline.
- **Legacy 2D (`engines/renderer-2d/`)**: Standalone SVG/HTML stage generator preserved for backward compatibility.

### 2.6 Audio & CLI (`packages/audio/`, `apps/studio/cli.ts`)
- `ffmpegMix.ts`: FFmpeg-based audio mixing (`amix`, `loudnorm -14 LUFS`) and MP4 muxing.
- `wav.ts`, `viNormalizer.ts`, `localTtsService.ts`: WAV parsing, RMS envelope, Vietnamese text normalization, VieNeu-TTS local bridge.
- `cli.ts`: Compiles scripts into `timeline.json`, `subtitles.srt`, `render-manifest.json`.

## 3. Technical Limitations & Missing Capabilities Discovered

1. **No Video Reverse Engineering Pipeline**: No FFprobe/FFmpeg video ingestion, adaptive frame extraction, scene boundary detection, color/lighting/motion/camera analysis, or audio/silence analysis.
2. **No Standardized Versioned Video Blueprint (`.md`) Contract**: `mdParser.ts` only supports informal Vietnamese/English dialogue scripts; it lacks a strict versioned Markdown Blueprint standard with structured YAML blocks (`metadata`, `global_style`, `asset_manifest`, `characters`, `scenes`, `animations`, `audio`, `subtitles`, `rendering`, `validation_rules`), schema validation, and explicit asset resolution with missing-asset reporting.
3. **Engine Fidelity Gaps for 90–95% Diorama Story Reconstruction**:
   - Missing keyframe animation tracks (`position`, `rotation`, `scale`, `opacity`, `expression`, `pose`, easing curves, loops) on characters and props.
   - Missing scene transition rendering (`fade`, `wipe-left`, `wipe-right`, `slide`, `whip-pan`) between shots in `Studio25DComposition`.
   - Missing rich 2.5D diorama room variants (striped wallpaper workshop with rug/curtains/wall clock/hanging bulb, Royal Palace hall with checkered floor & red carpet, night village street with power poles & moon, cozy living room, tiled kitchen, royal bedroom).
   - Missing expressive character archetypes (`cat-cartoon`, `royal-guard`, `electrocuted` hair-spike state, seated/kneeling/arm-crank poses, animated limbs).
   - Missing iconic scientific/story props (`amber-stone`, `sulfur-globe`, `leyden-jar`, `voltaic-pile`, `magnet-generator`, `steam-engine`, `power-pole`, `transformer-box`, `armchair`, `fridge`, `royal-bed`, `dresser`, `wall-clock`, `hanging-bulb`).
   - Missing VFX types (`ac-wave`, `hum-rings`, `steam-puff`, `glow-aura`, `shock-flash`, `wire-glow`).
   - Captions need configurable uppercase/bold broadcast styling matching the reference video's thick black stroke + crisp white/gold readability.
4. **No Real End-to-End Video Export from the 2.5D Stage**: Browser canvas frame capture -> FFmpeg H.264/AAC MP4 encoding pipeline (with audio muxing & subtitles) was not yet wired into the Express API.
5. **No Visual Comparison & QA System**: No reference-vs-reconstructed timestamped frame extraction, SSIM/PSNR + structural/color/timing comparison, or Markdown comparison report generator (`analysis/reconstruction-comparison.md`).

## 4. Architectural Principles for Upgrade

- Preserve all existing `packages/core`, `packages/director`, `packages/critic`, `engines/renderer-2d`, and `apps/remotion-studio` modules and backward compatibility with existing `.md` scripts.
- Add dedicated, decoupled packages:
  - `packages/reverse-engineer/` — FFprobe/FFmpeg video analysis, adaptive frame extraction, visual/motion/camera/audio analysis, scene breakdown, and Blueprint synthesis.
  - `packages/blueprint/` — Versioned Video Blueprint (`studio2d-blueprint/1.0`) Markdown parser, Zod validator, asset resolver, and Blueprint-to-Studio2D compiler.
  - `packages/qa-compare/` — Reference vs. reconstructed video comparison (FFmpeg SSIM/PSNR + color/luminance/timing analysis + Markdown report).
- Separate reverse analysis from deterministic forward rendering so Blueprints render identically without AI at render time.
