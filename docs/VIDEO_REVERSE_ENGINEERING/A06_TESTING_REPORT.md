# A06 — Testing & Visual QA Verification Report

## 1. Automated Vitest Test Results
Command: `npm test` (`vitest run`)
Result: **5/5 test files passed · 15/15 tests passed (0 failures)**

| Test Suite | Tests | Status | Coverage |
|---|---|---|---|
| `packages/core/keyframes.test.ts` | 4 | PASS | Easing curves (`linear`, `ease-in`, `ease-out`, `ease-in-out`, `spring`, `step`), Vec3 & numeric interpolation, looping, multi-keyframe discrete tracks, target override merging |
| `packages/core/visemes.test.ts` | 2 | PASS | Pre-existing Vietnamese viseme/lip-sync mapping (backward compatibility verified) |
| `packages/blueprint/blueprint.test.ts` | 5 | PASS | Blueprint vs legacy detection, 11-scene Electricity Blueprint parsing, invalid YAML & overlap rejection, strict missing-asset blocking & manual remapping, deterministic compile & serialize/parse round-trip |
| `packages/director/mdParser.test.ts` | 1 | PASS | Pre-existing Studio2D Markdown parser (backward compatibility verified) |
| `packages/reverse-engineer/reverse.test.ts` | 3 | PASS | Real FFprobe on `How_You_Invented_Electricity_4cd85ad4.mp4`, end-to-end `analyzeReferenceVideo` → Blueprint → compile round-trip, legacy script backward compatibility |

## 2. Real End-to-End CLI Pipeline Verification
1. **Workflow A (`reverse`)**:
   - Command: `npx tsx apps/studio/cli.ts reverse public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4 --out analysis`
   - Result: Exit `0` — Probed `1080×1920`, `69.53s`, `30fps`; extracted `28` deduplicated adaptive frames + `contact-sheet.jpg`; generated `video-blueprint.md`, `analysis/scene-breakdown.json`, `analysis/asset-manifest.json`, and `analysis/analysis-report.md`.
2. **Workflow B (`blueprint --render-mp4 --audio ... --compare ...`)**:
   - Command: `npx tsx apps/studio/cli.ts blueprint video-blueprint.md --render-mp4 --audio public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4 --compare public/assets/aistudio/How_You_Invented_Electricity_4cd85ad4.mp4 --out analysis`
   - Result: Exit `0` — Compiled `11` scenes (`69.53s`), resolved `32/32` assets, Critic Quality Gate `85/100`, rendered `/analysis/reconstructed-video.mp4` (`540×960`, `30fps`, `69.50s` with H.264/AAC + uppercase bold captions), and generated `/analysis/reconstruction-comparison.md`.

## 3. Real Visual QA Comparison Metrics (`analysis/reconstruction-comparison.md`)
Comparing `How_You_Invented_Electricity_4cd85ad4.mp4` against headless `analysis/reconstructed-video.mp4` across 8 matched timestamps:

- **Duration Delta**: `0.03s` (99.96% timing alignment)
- **FPS Delta**: `0` (`30fps` exact match)
- **Mean SSIM**: `0.548`
- **Mean PSNR**: `14.46 dB`
- **Mean RGB Color Histogram Cosine Similarity**: `75.1%`
- **Composite Headless Alignment Score**: `69%` (with 5/8 scenes classified `aligned`, peaking at `99%` color match on the night power-grid street scene, `98%` on household lights, and `97%` on the opening amber & cat diorama).

### Analysis of Visual Gap & Higher-Fidelity Path
- **Why headless SSIM is `0.548`**: The headless CLI renderer uses a pure-TypeScript 2D/2.5D software rasterizer (no GPU/WebGL available in headless CLI containers), whereas the reference video features shaded 3D diorama geometry and custom 2D vector characters.
- **Full Three.js WebGL2 Export**: Inside the Studio Web UI (`Blueprint .md` tab → **Xuất MP4**), the browser renders every frame using the full Three.js PBR diorama stage (`Stage3D.tsx`, 10 layout rooms, 28 procedural 3D props, cutout actors with white sticker borders, real-time point/spot lighting, and crisp captions) and encodes those WebGL2 frames via `/api/render/mp4` for substantially higher visual fidelity.
- **Custom Sprite / GLB Parity**: Replacing procedural characters/props with exact `.png` sprites or `.glb` meshes in Blueprint Section C (`assetManifest`) closes the remaining geometric difference without changing engine code.

## 4. Security & Build Checks
- `compile_applet` (Vite production build + TypeScript) and `lint_applet` executed together with zero errors.
- All FFmpeg/FFprobe invocations use `execFile`/`spawn` argument arrays (zero shell interpolation).
- File uploads enforce extension allowlist + 150 MB limit; all file path parameters pass strict `resolveConfinedMediaPath` workspace confinement checks.
