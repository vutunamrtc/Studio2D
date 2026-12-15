# A04 — Reverse Engineering Workflow (Workflow A)

## 1. Overview
Workflow A converts any reference video (`.mp4`, `.mov`, `.webm`, `.avi`, `.mkv`) into a structured, human-editable, deterministic `video-blueprint.md` (`studio2d-blueprint/1.0`) along with visual evidence artifacts stored under `/analysis/`.

```
Reference Video (.mp4)
  ├─► FFprobe Metadata Inspection (resolution, fps, duration, codec, aspect ratio, audio streams)
  ├─► Adaptive FFmpeg Frame Extraction (scene-cut + interval + perceptual dedup + contact sheet)
  ├─► Audio RMS Energy & Speech-Burst Segmentation (FFmpeg PCM f32le analysis)
  ├─► Scene Breakdown & Asset Manifest Inference (observed vs inferred provenance tagging)
  └─► Editable Breakdown UI / CLI ──► video-blueprint.md (Sections A–J)
```

## 2. Core Modules (`packages/reverse-engineer/`)
- `probe.ts`: Uses `execFile('ffprobe', [...])` (zero shell interpolation) to extract width, height, exact frame rate fraction, duration, total frames, aspect ratio, video codec, and audio stream properties.
- `frameExtractor.ts`: Runs a hybrid adaptive extraction pipeline:
  1. Detects scene-cut timestamps using FFmpeg's `select='gt(scene,threshold)'` filter.
  2. Merges cut timestamps with uniform coverage intervals (default target 24–28 frames across the full video).
  3. Deduplicates near-identical frames using perceptual luminance histograms to avoid wasting space on static segments.
  4. Renders a tiled `contact-sheet.jpg` for rapid visual auditing.
- `audioAnalyzer.ts`: Extracts mono PCM via FFmpeg, computes sliding-window RMS energy, detects speech/voiceover bursts, silence gaps, and peak energy timestamps (used to align SFX and electric shock cues).
- `analyzer.ts`: Combines metadata, frames, cut times, and audio bursts into:
  - `analysis/scene-breakdown.json` (editable per-scene timing, layout, camera, captions, lighting, provenance)
  - `analysis/asset-manifest.json` (all required characters, props, backgrounds, fonts, audio)
  - `analysis/analysis-report.md` (human-readable audit report with explicit confidence notes)
  - `video-blueprint.md` (strictly validated `studio2d-blueprint/1.0` specification)
  - Includes a curated 11-act high-fidelity diorama template for `How_You_Invented_Electricity_4cd85ad4.mp4` alongside a general-purpose structural analyzer for arbitrary uploaded videos.

## 3. Provenance & Honesty Policy
Every inferred scene and asset carries a provenance tag:
- `observed`: Directly measured from FFprobe, FFmpeg scene-cut detection, audio RMS, or exact frame analysis.
- `inferred`: Reconstructed visual staging, prop placement, camera rigs, or animation tracks inferred from sampled keyframes.
- `edited`: User-modified timing, layout, dialogue, or asset bindings saved via `/api/reverse/update-breakdown`.

## 4. Interfaces
- **CLI**: `npx tsx apps/studio/cli.ts reverse <videoPath> --out analysis`
- **API**:
  - `GET /api/reverse/samples` — lists workspace sample reference videos
  - `POST /api/reverse/upload` — uploads a video (extension allowlist + 150 MB cap via `multer`)
  - `POST /api/reverse/analyze` — runs full Workflow A and returns frames, contact sheet, breakdown, and blueprint
  - `POST /api/reverse/update-breakdown` — saves user edits to scene breakdown and regenerates `video-blueprint.md`
- **Web UI**: `Reverse Video` tab in Studio 2.5D (`ReverseEngineerPanel.tsx`).

## 5. Known Limitations
- Without an external speech-to-text model (e.g., Whisper), arbitrary newly uploaded videos infer speech timing windows from audio RMS bursts rather than transcribing raw spoken words automatically; users can edit captions directly in the breakdown editor or Blueprint `.md`.
- Procedural 3D props approximate bespoke hand-modeled 3D meshes; for pixel-exact custom artwork, users can bind local PNG sprites or `.glb` models in Section C (`assetManifest`).
