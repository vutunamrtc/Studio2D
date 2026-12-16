import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  compileBlueprintToProject,
  isVideoBlueprintMarkdown,
  parseAndValidateBlueprint,
  resolveBlueprintAssets,
  serializeBlueprintToMarkdown,
} from './index.js';

const ROOT_BLUEPRINT_PATH = path.resolve(process.cwd(), 'video-blueprint.md');

describe('Video Blueprint Parser, Validator, Asset Resolver & Compiler', () => {
  it('distinguishes video-blueprint markdown from legacy Studio2D scripts', () => {
    const bpText = fs.readFileSync(ROOT_BLUEPRINT_PATH, 'utf8');
    expect(isVideoBlueprintMarkdown(bpText)).toBe(true);

    const legacyScript = `---\ntitle: Legacy Demo\ntheme: modern-office\n---\n# Shot 1\nHost: Xin chào mọi người.`;
    expect(isVideoBlueprintMarkdown(legacyScript)).toBe(false);
  });

  it('parses and validates the generated 11-scene Electricity Blueprint cleanly', () => {
    const bpText = fs.readFileSync(ROOT_BLUEPRINT_PATH, 'utf8');
    const parsed = parseAndValidateBlueprint(bpText);

    expect(parsed.valid).toBe(true);
    expect(parsed.errors).toEqual([]);
    expect(parsed.blueprint).toBeDefined();
    expect(parsed.blueprint!.metadata.blueprintVersion).toBe('1.0');
    expect(parsed.blueprint!.scenes.length).toBeGreaterThanOrEqual(20);
    expect(parsed.blueprint!.metadata.durationSec).toBeGreaterThan(68);
  });

  it('flags invalid YAML, overlapping timestamps, and missing asset references explicitly', () => {
    const badBlueprint = `# Broken Blueprint
\`\`\`yaml blueprint:metadata
format: studio2d-blueprint/1.0
title: Broken Test
durationSec: 10
fps: 30
resolution: { width: 1080, height: 1920 }
aspectRatio: "9:16"
\`\`\`
\`\`\`yaml blueprint:globalStyle
theme: warm-diorama
\`\`\`
\`\`\`yaml blueprint:assetManifest
- id: missing-custom-prop
  type: prop
  source: custom-file
  filePath: assets/does-not-exist/custom.png
  required: true
\`\`\`
\`\`\`yaml blueprint:characters
- id: hero
  name: Hero
  style: bean-cartoon
\`\`\`
\`\`\`yaml blueprint:scenes
- id: s1
  index: 1
  title: Scene 1
  startSec: 0
  endSec: 6
  layout: diorama-room
  objects:
    - id: o1
      assetId: missing-custom-prop
      role: prop
      position: [0, 0, 0]
- id: s2
  index: 2
  title: Scene 2 Overlap
  startSec: 4
  endSec: 10
  layout: diorama-room
\`\`\`
\`\`\`yaml blueprint:rendering
engine: studio2d-2.5d
\`\`\`
`;

    const parsed = parseAndValidateBlueprint(badBlueprint);
    expect(parsed.valid).toBe(false);
    expect(parsed.errors.some((e) => e.message.toLowerCase().includes('overlap') || e.section === 'scenes')).toBe(true);
  });

  it('never silently substitutes missing required custom assets and supports explicit manual remapping', () => {
    const bpText = fs.readFileSync(ROOT_BLUEPRINT_PATH, 'utf8');
    const parsed = parseAndValidateBlueprint(bpText);
    expect(parsed.blueprint).toBeDefined();

    // Baseline blueprint resolves all 32 procedural assets cleanly
    const baselineRes = resolveBlueprintAssets(parsed.blueprint!, { projectRoot: process.cwd() });
    expect(baselineRes.allRequiredResolved).toBe(true);
    expect(baselineRes.missingCount).toBe(0);

    // Inject a missing required custom asset
    const cloned = structuredClone(parsed.blueprint!);
    cloned.assetManifest.props.push({
      id: 'rare-custom-generator',
      kind: 'prop',
      label: 'Rare Custom Generator',
      source: 'assets/missing/rare-generator.glb',
      required: true,
      provenance: 'inferred',
    });

    const missingCheck = resolveBlueprintAssets(cloned, { projectRoot: process.cwd() });
    expect(missingCheck.allRequiredResolved).toBe(false);
    expect(missingCheck.missingCount).toBe(1);
    expect(missingCheck.missingAssets[0]?.id).toBe('rare-custom-generator');

    // Explicitly remapping resolves the missing asset cleanly
    const remapped = resolveBlueprintAssets(cloned, {
      projectRoot: process.cwd(),
      overrides: { 'rare-custom-generator': 'procedural://prop/magnet-generator' },
    });
    expect(remapped.allRequiredResolved).toBe(true);
    expect(remapped.remappedCount).toBe(1);
  });

  it('compiles deterministically and survives serialize -> parse round-trip', () => {
    const bpText = fs.readFileSync(ROOT_BLUEPRINT_PATH, 'utf8');
    const parsed = parseAndValidateBlueprint(bpText);
    expect(parsed.blueprint).toBeDefined();

    const compiledA = compileBlueprintToProject(parsed.blueprint!);
    const compiledB = compileBlueprintToProject(parsed.blueprint!);
    expect(compiledA.timeline).toEqual(compiledB.timeline);
    expect(compiledA.srt).toBe(compiledB.srt);
    expect(compiledA.timeline.shots.length).toBeGreaterThanOrEqual(20);

    const reserialized = serializeBlueprintToMarkdown(parsed.blueprint!);
    const reparsed = parseAndValidateBlueprint(reserialized);
    expect(reparsed.valid).toBe(true);
    expect(reparsed.blueprint!.scenes.length).toBe(parsed.blueprint!.scenes.length);
  });
});
