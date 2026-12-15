# A05 — Forward Rendering Workflow (Workflow B)

## 1. Overview
Workflow B takes any valid `video-blueprint.md` (`studio2d-blueprint/1.0`) — whether reverse-engineered from a reference video or authored from scratch to create brand-new videos in the same 2.5D diorama style — and deterministically compiles, previews, and exports it to MP4 with **zero AI calls at render time**.

```
video-blueprint.md (Sections A–J)
  ├─► Schema Parser & Integrity Validator (packages/blueprint/parser.ts)
  ├─► Strict Asset Resolver & Missing-Asset Gate (packages/blueprint/assetResolver.ts)
  ├─► Deterministic Project Compiler (packages/blueprint/compiler.ts)
  ├─► Native Studio2D Timeline + Critic Quality Gate
  ├─► Real-Time 2.5D Three.js Stage Preview (Studio25DComposition + Stage3D)
  └─► Deterministic MP4 Export (WebGL2 frame capture OR headless FFmpeg 2.5D renderer)
```

## 2. Deterministic Pipeline Stages
1. **Detection & Parsing (`packages/blueprint/parser.ts`)**:
   - `isVideoBlueprintMarkdown(md)` detects `blueprint:*` fenced YAML blocks (`studio2d-blueprint/1.0`) while leaving legacy Studio2D `.md` scripts routed cleanly through `compileMarkdownScript`.
   - Parses all 10 blueprint sections (`metadata`, `globalStyle`, `assetManifest`, `characters`, `scenes`, `animations`, `audio`, `subtitles`, `rendering`, `validationRules`) using Zod schemas.
   - Runs structural integrity checks: chronological non-overlapping scene timestamps, valid character/asset ID references, camera/layout enums, and subtitle timing consistency.
2. **Strict Asset Resolution (`packages/blueprint/assetResolver.ts`)**:
   - Resolves `procedural://character/*`, `procedural://prop/*`, `procedural://layout/*`, `procedural://vfx/*`, `procedural://font/*`, and path-confined workspace files.
   - **No Silent Bad Substitution Policy**: Any missing required asset is explicitly listed in `missingAssets` with `allRequiredResolved: false`. Rendering/compilation requires the user to either supply the missing file or pass an explicit manual remap in `overrides`.
3. **Compilation to Studio2D Project (`packages/blueprint/compiler.ts`)**:
   - Compiles Blueprint scenes into native `Script`, `Character[]`, and `Timeline` objects using explicit timestamps (`explicitStartMs` / `explicitEndMs`), `AnimationTrack[]`, `LightingOverride`, `Transition`, `SubtitleStyle`, and `VfxEvent[]`.
   - Runs deterministically: compiling the same Blueprint twice produces byte-identical timeline JSON and SRT subtitles.
4. **2.5D Stage Rendering (`apps/remotion-studio/src/`)**:
   - **Layouts**: `diorama-room`, `flyout-world`, `palace-hall`, `power-street`, `royal-bedroom`, `living-room`, `kitchen-room`, `dresser-closeup`, plus legacy `split-compare` and `infographic-stage`.
   - **Characters**: Cutout actors with white sticker border, `bean-cartoon`, `chibi`, `stickman`, `cat-cartoon`, `royal-guard`, `png-sprite`, electrocuted spiky hair, shock jitter, and pose rigging.
   - **Props & VFX**: 28+ procedural 3D props (`amber-stone`, `sulfur-globe`, `leyden-jar`, `voltaic-pile`, `magnet-generator`, `steam-engine`, `power-pole`, `transformer-box`, `armchair`, `fridge`, `royal-bed`, `dresser`, `wall-clock`, `hanging-bulb`, `picket-fence`, `pedestal`, `rug`, `table-lamp`, etc.) and 9 VFX types (`electric-spark`, `cable-pulse`, `ac-wave`, `hum-rings`, `steam-puff`, `glow-aura`, `shock-flash`, `wire-glow`, `particles`).
   - **Keyframes**: `evaluateTargetAnimations` interpolates `position`, `rotation`, `scale`, `opacity`, `emissiveIntensity`, `emotion`, and `pose` deterministically at every frame.
5. **MP4 Export (`packages/render-mp4/index.ts`)**:
   - **Mode 1 — Browser WebGL2 Capture**: `Studio25DComposition` exposes `captureCompositeFrameAt(frame)` to composite Three.js WebGL2 frames + crisp captions, posted to `POST /api/render/mp4` (`renderFramesToMp4`) for H.264/AAC encoding.
   - **Mode 2 — Headless Deterministic Server/CLI Renderer**: `renderTimelineHeadlessMp4` rasterizes the 2.5D diorama scenes, props, cutout actors, VFX, camera moves, transitions, and uppercase bold ASS subtitles via FFmpeg (`libx264` + `libass` + `aac`) with zero browser dependency.

## 3. Creating New Videos in the Same Style
Users can duplicate `video-blueprint.md` (or edit directly in the `Blueprint .md` tab), change scenes, characters, dialogue, props, layouts, and animations, and click **Biên dịch & Nạp lên Sân khấu 2.5D** → **Xuất MP4** to produce brand-new 2.5D diorama videos without any reverse-engineering step.
