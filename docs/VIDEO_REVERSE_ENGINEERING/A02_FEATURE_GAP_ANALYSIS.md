# A02 — Feature Gap Analysis

Comparison between the requirements of the **Studio2D Bidirectional Video Reverse Engineering & Forward Rendering Platform** (targeting 90–95% structural and visual fidelity on 2.5D diorama-style explainer videos such as *How You Invented Electricity*) and the baseline Studio2D codebase audited in `A01_ARCHITECTURE_AUDIT.md`.

## 1. Capability Evaluation Matrix

| Capability | Status | Priority | Required Action |
|---|---|---|---|
| **Scene management** | `NEEDS_IMPROVEMENT` | P0 | Extend `ShotSchema` / `TimelineShotSchema` with `environmentPreset`, `layers`, `animationTracks`, `transitionDurationMs`, `lightingOverride`, `audioEvents`, and `subtitleTracks`. |
| **Character management** | `NEEDS_IMPROVEMENT` | P0 | Add `cat-cartoon`, `royal-guard`, and customizable outfits/accessories; add `electrocuted`, `shocked`, `proud`, `sleeping` expressions and `kneel`, `crank`, `jump`, `sit-armchair`, `bed-rest` poses. |
| **Layer management** | `NEEDS_IMPROVEMENT` | P1 | Add explicit foreground/midground/background layer ordering and opacity/depth controls per scene element. |
| **Timeline** | `NEEDS_IMPROVEMENT` | P0 | Preserve existing `buildTimeline()`, add support for explicit Blueprint scene timestamps (`startSec`/`endSec`), keyframe tracks, audio event tracks, and custom subtitle tracks. |
| **Keyframe animation** | `MISSING` | P0 | Implement deterministic data-driven keyframe evaluator (`packages/core/keyframes.ts`) supporting `position`, `rotation`, `scale`, `opacity`, `emissiveIntensity`, `pose`, `emotion` with easing (`linear`, `ease-in`, `ease-out`, `ease-in-out`, `spring`, `step`) and looping. |
| **Motion paths** | `NEEDS_IMPROVEMENT` | P1 | Extend `CameraRig` and actor/prop motion evaluation to support multi-waypoint Catmull-Rom / piecewise linear motion paths. |
| **Camera movement** | `NEEDS_IMPROVEMENT` | P0 | Add `track-target`, `zoom-to-prop`, `dolly-up`, `crane-out` presets and keyframed camera `from`/`to`/`target`/`fov` overrides. |
| **Scene transitions** | `MISSING` | P0 | Implement frame-deterministic visual transitions (`cut`, `fade`, `crossfade`, `wipe-left`, `wipe-right`, `slide-left`, `whip-pan`) in `Studio25DComposition` and MP4 exporter. |
| **Visual effects (VFX)** | `NEEDS_IMPROVEMENT` | P0 | Add `ac-wave`, `hum-rings`, `steam-puff`, `glow-aura`, `shock-flash`, `wire-glow`, and configurable shadow/blur/glow parameters. |
| **3D Environments & Props** | `NEEDS_IMPROVEMENT` | P0 | Add diorama room variants (`workshop-room`, `palace-hall`, `village-flyout`, `power-street`, `living-room`, `kitchen-room`, `royal-bedroom`) and composite procedural props (`amber-stone`, `sulfur-globe`, `leyden-jar`, `voltaic-pile`, `magnet-generator`, `steam-engine`, `power-pole`, `transformer-box`, `armchair`, `fridge`, `royal-bed`, `dresser`, `wall-clock`, `hanging-bulb`). |
| **Audio synchronization** | `NEEDS_IMPROVEMENT` | P1 | Support Blueprint audio timeline (voice-over, music, SFX, start/end, volume, fade-in/fade-out) and FFmpeg mixing + reference audio extraction/sync. |
| **Subtitle synchronization** | `NEEDS_IMPROVEMENT` | P0 | Support Blueprint subtitle timeline with explicit font, size, color, outline, shadow, uppercase/position styling, and word-level timing. |
| **Video Reverse Engineering** | `MISSING` | P0 | Build `packages/reverse-engineer/` with FFprobe metadata extraction, adaptive multi-strategy frame extraction (interval + scene-change + keyframes + motion), contact sheet generation, visual/color/motion/camera/audio analysis, and `scene-breakdown.json` output. |
| **Markdown Blueprint standard** | `MISSING` | P0 | Define versioned `studio2d-blueprint/1.0` Markdown specification with structured YAML blocks (`A03_VIDEO_BLUEPRINT_SPEC.md`) and serializer. |
| **Blueprint parser & validator** | `MISSING` | P0 | Build `packages/blueprint/` parser, Zod schema validator, timestamp/reference integrity checker, and actionable error reporting. |
| **Asset resolution** | `MISSING` | P0 | Build explicit asset manifest resolver that maps procedural/local/file assets, surfaces missing asset lists without silent wrong substitution, and supports user remapping/confirmation. |
| **MP4 Rendering / Export** | `NEEDS_IMPROVEMENT` | P0 | Implement server-side frame-sequence/WebM-to-MP4 + procedural headless canvas/FFmpeg MP4 render endpoint with resolution/FPS/codec/audio muxing. |
| **Video comparison & QA** | `MISSING` | P0 | Build `packages/qa-compare/` extracting matched-timestamp frames from reference & reconstructed videos, computing SSIM/PSNR + histogram/luminance/scene-timing deltas, and outputting `analysis/reconstruction-comparison.md`. |

## 2. Implementation Priorities

1. **P0 — Core Bidirectional Spine**: Reverse Engineering Engine (`packages/reverse-engineer`), Blueprint Standard/Parser/Validator/Asset Resolver (`packages/blueprint`), Unified Keyframe + Scene + 2.5D Diorama Engine upgrade (`packages/core`, `apps/remotion-studio`), and Visual QA Comparison (`packages/qa-compare`).
2. **P0 — 90–95% Visual Fidelity Upgrade**: Expand 2.5D environments, characters (Inventor, Cartoon Cat, Royal Guards, Electrocuted state), scientific/story props, lighting warmth, selective bloom, dynamic transitions, and bold broadcast captions.
3. **P1 — Complete Interactive Studio UI & Export**: Reverse Engineering tab (upload/select reference video, configure analysis, inspect scenes/frames, edit breakdown, export Blueprint), Blueprint Importer/Validator/Asset Resolver tab, Visual Comparison QA tab, and MP4 Export pipeline.
