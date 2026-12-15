import fs from 'node:fs';
import path from 'node:path';
import {
  CharacterStyleSchema,
  LayoutModeSchema,
  PropModelSchema,
  THEME_PACKS,
} from '../core/index.js';
import type { BlueprintAssetEntry, VideoBlueprint } from './schema.js';

export type AssetResolutionStatus = 'resolved' | 'missing' | 'remapped';

export interface ResolvedAssetEntry {
  id: string;
  kind: BlueprintAssetEntry['kind'];
  label: string;
  declaredSource: string;
  resolvedSource: string | null;
  status: AssetResolutionStatus;
  required: boolean;
  reason?: string;
  suggestedAlternatives: string[];
}

export interface AssetResolutionReport {
  allRequiredResolved: boolean;
  resolvedCount: number;
  missingCount: number;
  remappedCount: number;
  entries: ResolvedAssetEntry[];
  missingAssets: ResolvedAssetEntry[];
}

const BUILTIN_FONTS = new Set([
  'be-vietnam-pro',
  'jetbrains-mono',
  'caveat',
  'inter',
  'permanent-marker',
]);

function getProceduralCatalog(kind: BlueprintAssetEntry['kind']): string[] {
  if (kind === 'character') {
    return CharacterStyleSchema.options.map((o) => `procedural://character/${o}`);
  }
  if (kind === 'background') {
    return LayoutModeSchema.options.map((o) => `procedural://layout/${o}`);
  }
  if (kind === 'prop') {
    return PropModelSchema.options.filter((o) => o !== 'glb').map((o) => `procedural://prop/${o}`);
  }
  if (kind === 'font') {
    return Array.from(BUILTIN_FONTS).map((f) => `procedural://font/${f}`);
  }
  if (kind === 'audio') {
    return ['procedural://audio/lofi-ducking', 'procedural://audio/tts-local', 'procedural://audio/sfx-synth'];
  }
  return [];
}

function checkLocalFileSafe(sourcePath: string, projectRoot: string): string | null {
  const cleaned = sourcePath.replace(/^\/+/, '');
  const candidateRoots = [
    path.resolve(projectRoot, 'public'),
    path.resolve(projectRoot, 'assets'),
    path.resolve(projectRoot, 'workspace'),
    path.resolve(projectRoot),
  ];

  for (const base of candidateRoots) {
    const resolved = path.resolve(base, cleaned);
    const inBounds = resolved === base || resolved.startsWith(base + path.sep);
    if (!inBounds) continue;
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return resolved;
    }
  }
  return null;
}

function isProceduralSourceValid(source: string): boolean {
  const match = /^procedural:\/\/(character|layout|background|prop|theme|font|audio|vfx)\/([a-z0-9-]+)$/i.exec(source);
  if (!match) return false;
  const [, category, name] = match;
  const key = name!.toLowerCase();
  if (category === 'character') return CharacterStyleSchema.safeParse(key).success;
  if (category === 'layout' || category === 'background') return LayoutModeSchema.safeParse(key).success;
  if (category === 'prop') return PropModelSchema.safeParse(key).success;
  if (category === 'theme') return Boolean(THEME_PACKS[key]);
  if (category === 'font') return BUILTIN_FONTS.has(key);
  if (category === 'audio') return ['lofi-ducking', 'tts-local', 'sfx-synth', 'ambient-hum', 'spark-sfx'].includes(key);
  if (category === 'vfx') return true;
  return false;
}

/**
 * Resolves every asset declared in the Blueprint's Asset Manifest.
 * Never silently substitutes visually incompatible assets; missing assets are surfaced explicitly
 * so users can supply manual mappings via `overrides` and confirm before rendering.
 */
export function resolveBlueprintAssets(
  blueprint: VideoBlueprint,
  options: {
    projectRoot?: string;
    overrides?: Readonly<Record<string, string>>;
    checkFilesystem?: boolean;
  } = {},
): AssetResolutionReport {
  const projectRoot = options.projectRoot ?? process.cwd();
  const overrides = options.overrides ?? {};
  const checkFs = options.checkFilesystem ?? (typeof process !== 'undefined' && typeof fs.existsSync === 'function');

  const allEntries: BlueprintAssetEntry[] = [
    ...blueprint.assetManifest.characters,
    ...blueprint.assetManifest.backgrounds,
    ...blueprint.assetManifest.props,
    ...blueprint.assetManifest.images,
    ...blueprint.assetManifest.audio,
    ...blueprint.assetManifest.fonts,
  ];

  const resolvedEntries: ResolvedAssetEntry[] = allEntries.map((entry) => {
    const overrideSource = overrides[entry.id]?.trim();
    const candidateSource = overrideSource || entry.source;
    const wasOverridden = Boolean(overrideSource && overrideSource !== entry.source);

    if (candidateSource.startsWith('procedural://')) {
      if (isProceduralSourceValid(candidateSource)) {
        return {
          id: entry.id,
          kind: entry.kind,
          label: entry.label,
          declaredSource: entry.source,
          resolvedSource: candidateSource,
          status: wasOverridden ? 'remapped' : 'resolved',
          required: entry.required,
          suggestedAlternatives: [],
        };
      }
      return {
        id: entry.id,
        kind: entry.kind,
        label: entry.label,
        declaredSource: entry.source,
        resolvedSource: null,
        status: 'missing',
        required: entry.required,
        reason: `Không tìm thấy procedural asset "${candidateSource}" trong thư viện Studio2D.`,
        suggestedAlternatives: getProceduralCatalog(entry.kind).slice(0, 6),
      };
    }

    if (checkFs) {
      const diskPath = checkLocalFileSafe(candidateSource, projectRoot);
      if (diskPath) {
        return {
          id: entry.id,
          kind: entry.kind,
          label: entry.label,
          declaredSource: entry.source,
          resolvedSource: candidateSource,
          status: wasOverridden ? 'remapped' : 'resolved',
          required: entry.required,
          suggestedAlternatives: [],
        };
      }
      return {
        id: entry.id,
        kind: entry.kind,
        label: entry.label,
        declaredSource: entry.source,
        resolvedSource: null,
        status: 'missing',
        required: entry.required,
        reason: `Không tìm thấy tệp cục bộ "${candidateSource}" trong dự án.`,
        suggestedAlternatives: getProceduralCatalog(entry.kind).slice(0, 6),
      };
    }

    // Browser-only fallback: treat non-empty HTTP/workspace URLs as pending/resolved unless clearly empty
    if (candidateSource.startsWith('/') || candidateSource.startsWith('http')) {
      return {
        id: entry.id,
        kind: entry.kind,
        label: entry.label,
        declaredSource: entry.source,
        resolvedSource: candidateSource,
        status: wasOverridden ? 'remapped' : 'resolved',
        required: entry.required,
        suggestedAlternatives: [],
      };
    }

    return {
      id: entry.id,
      kind: entry.kind,
      label: entry.label,
      declaredSource: entry.source,
      resolvedSource: null,
      status: 'missing',
      required: entry.required,
      reason: `Đường dẫn tài nguyên "${candidateSource}" chưa hợp lệ.`,
      suggestedAlternatives: getProceduralCatalog(entry.kind).slice(0, 6),
    };
  });

  const missingAssets = resolvedEntries.filter((e) => e.status === 'missing');
  const remappedCount = resolvedEntries.filter((e) => e.status === 'remapped').length;
  const resolvedCount = resolvedEntries.filter((e) => e.status !== 'missing').length;
  const allRequiredResolved = !missingAssets.some((m) => m.required);

  return {
    allRequiredResolved,
    resolvedCount,
    missingCount: missingAssets.length,
    remappedCount,
    entries: resolvedEntries,
    missingAssets,
  };
}
