# A03 — Studio2D Video Blueprint Markdown Specification (`studio2d-blueprint/1.0`)

## 1. Design Principles

- **Human-readable & Machine-parseable**: Standard Markdown document with clearly labeled sections and fenced `yaml` data blocks (` ```yaml blueprint:<section> `).
- **Versioned & Deterministic**: Every Blueprint declares `blueprintVersion: "1.0"`. Forward rendering compiles structured blocks directly into Studio2D's internal `Project`/`Timeline` model with **zero AI interpretation at render time**.
- **Explicit Provenance**: Reverse-engineered Blueprints annotate provenance (`observed` vs `inferred`) and confidence scores so users know what was directly measured (e.g., timestamps, resolution, color palette, audio loudness) versus inferred (e.g., character archetype, prop mapping).
- **Strict Validation & Asset Integrity**: Missing assets or broken IDs fail validation with actionable diagnostics and require explicit user mapping or confirmation.

## 2. Required Sections

A compliant `video-blueprint.md` contains the following 10 structured fenced YAML blocks:

| Block Tag | Section | Purpose |
|---|---|---|
| `blueprint:metadata` | A. Metadata | `blueprintVersion`, `projectName`, `title`, `durationSec`, `width`, `height`, `fps`, `aspectRatio`, `audio` |
| `blueprint:global_style` | B. Global Style | `artStyle`, `theme`, `colorPalette`, `characterStyle`, `backgroundStyle`, `lighting`, `consistencyRules` |
| `blueprint:asset_manifest` | C. Asset Manifest | Unique-ID registry of `characters`, `backgrounds`, `props`, `images`, `audio`, `fonts` |
| `blueprint:characters` | D. Character Definitions | Appearance, proportions, default position/scale/pose, expressions, available animations |
| `blueprint:scenes` | E. Scene Definitions | Ordered scenes with `id`, `startSec`, `endSec`, `durationSec`, `environment`, `background`, `camera`, `characters`, `objects`, `layers`, `vfx`, `transition`, `provenance` |
| `blueprint:animations` | F. Animation Timeline | Keyframed property tracks (`targetType`, `targetId`, `sceneId`, `property`, `startSec`, `endSec`, `from`, `to`, `easing`, `loop`, `keyframes`) |
| `blueprint:audio` | G. Audio Timeline | Voice-over, background music, SFX events (`id`, `kind`, `assetId`, `startSec`, `endSec`, `volume`, `fadeInSec`, `fadeOutSec`, `text`) |
| `blueprint:subtitles` | H. Subtitle Timeline | Styled caption entries (`id`, `text`, `startSec`, `endSec`, `position`, `font`, `fontSize`, `color`, `outlineColor`, `outlineWidth`, `shadow`, `uppercase`, `animation`) |
| `blueprint:rendering` | I. Rendering Configuration | `width`, `height`, `fps`, `codec`, `bitrate`, `format`, `audioCodec`, `audioBitrate`, `preset` |
| `blueprint:validation_rules` | J. Validation Rules | Mandatory schema invariants (`requireAssetResolution`, `allowOverlapToleranceMs`, `strictTimestamps`, `minFps`, `maxFps`) |

## 3. Canonical Example Snippet

````markdown
## F. Animation Timeline

```yaml blueprint:animations
- id: anim-rub-amber
  sceneId: SC01
  targetType: character
  targetId: inventor
  property: position
  startSec: 0.0
  endSec: 2.2
  from: [-0.35, 0.0, 0.15]
  to: [-0.25, 0.0, 0.2]
  easing: ease-in-out
  loop: false
```
````

## 4. Parser & Validator Contract (`packages/blueprint/`)

1. Extract all fenced YAML blocks tagged `blueprint:<section>` (also supporting fallback heading-based YAML blocks).
2. Validate `blueprintVersion` matches supported major version `1.x`.
3. Validate every section against strict Zod schemas (`VideoBlueprintSchema`).
4. Cross-check referential integrity:
   - Every scene's `characters[].characterId` exists in `characters` and `asset_manifest`.
   - Every scene's `objects[].assetId` or `model` is registered in `asset_manifest`.
   - Every animation's `sceneId` and `targetId` exist.
   - Scene timing is monotonically non-decreasing with no negative durations; end timestamps match `durationSec` within tolerance.
   - Audio & subtitle ranges stay within `[0, metadata.durationSec]`.
5. Run Asset Resolution (`resolveBlueprintAssets()`):
   - Procedural Studio2D built-ins (`procedural://...`) resolve automatically.
   - Workspace/public files verify existence on disk (confined safely inside project root).
   - Unresolved IDs/paths are returned in `missingAssets[]` with suggested compatible replacements — never silently swapped with an incompatible visual asset.
6. Compile validated Blueprint directly into a native Studio2D `{ project, script, characters, timeline, srt }`.
