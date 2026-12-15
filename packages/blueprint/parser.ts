import { parse as parseYaml } from 'yaml';
import {
  BLUEPRINT_SPEC_VERSION,
  VideoBlueprintSchema,
  type VideoBlueprint,
} from './schema.js';

export interface BlueprintValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  section: string;
  message: string;
  suggestion?: string;
}

export interface ParsedBlueprintResult {
  valid: boolean;
  blueprint: VideoBlueprint | null;
  errors: BlueprintValidationIssue[];
  warnings: BlueprintValidationIssue[];
  detectedBlocks: string[];
}

const SECTION_ALIASES: Record<string, string> = {
  metadata: 'metadata',
  global_style: 'globalStyle',
  globalstyle: 'globalStyle',
  style: 'globalStyle',
  asset_manifest: 'assetManifest',
  assetmanifest: 'assetManifest',
  assets: 'assetManifest',
  characters: 'characters',
  scenes: 'scenes',
  animations: 'animations',
  animation_timeline: 'animations',
  audio: 'audio',
  audio_timeline: 'audio',
  subtitles: 'subtitles',
  subtitle_timeline: 'subtitles',
  rendering: 'rendering',
  rendering_config: 'rendering',
  validation_rules: 'validationRules',
  validationrules: 'validationRules',
};

function inferSectionFromHeading(heading: string): string | null {
  const lower = heading.toLowerCase();
  if (lower.includes('metadata')) return 'metadata';
  if (lower.includes('global style')) return 'globalStyle';
  if (lower.includes('asset manifest')) return 'assetManifest';
  if (lower.includes('character')) return 'characters';
  if (lower.includes('scene')) return 'scenes';
  if (lower.includes('animation')) return 'animations';
  if (lower.includes('audio')) return 'audio';
  if (lower.includes('subtitle')) return 'subtitles';
  if (lower.includes('rendering')) return 'rendering';
  if (lower.includes('validation')) return 'validationRules';
  return null;
}

/**
 * Extracts structured YAML or JSON blocks from a Markdown Video Blueprint.
 * Supports explicit tags (` ```yaml blueprint:scenes `) as well as heading-scoped ` ```yaml ` blocks.
 */
export function extractBlueprintBlocks(markdown: string): {
  blocks: Record<string, unknown>;
  detectedBlocks: string[];
  parseErrors: BlueprintValidationIssue[];
} {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: Record<string, unknown> = {};
  const detectedBlocks: string[] = [];
  const parseErrors: BlueprintValidationIssue[] = [];

  let currentHeading = '';
  let inFence = false;
  let fenceLang = '';
  let fenceSection: string | null = null;
  let buffer: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (!inFence) {
      if (/^#{1,3}\s+/.test(line)) {
        currentHeading = line.replace(/^#{1,3}\s+/, '').trim();
        continue;
      }
      const openMatch = /^```(yaml|yml|json)(?:\s+blueprint:([a-zA-Z0-9_-]+))?\s*$/i.exec(line.trim());
      if (openMatch) {
        inFence = true;
        fenceLang = openMatch[1]!.toLowerCase();
        const explicitTag = openMatch[2]?.toLowerCase();
        if (explicitTag && SECTION_ALIASES[explicitTag]) {
          fenceSection = SECTION_ALIASES[explicitTag]!;
        } else {
          fenceSection = inferSectionFromHeading(currentHeading);
        }
        buffer = [];
      }
    } else if (line.trim() === '```') {
      inFence = false;
      if (fenceSection) {
        const raw = buffer.join('\n').trim();
        try {
          const parsed = fenceLang === 'json' ? JSON.parse(raw) : parseYaml(raw);
          blocks[fenceSection] = parsed;
          detectedBlocks.push(fenceSection);
        } catch (err) {
          parseErrors.push({
            severity: 'error',
            code: 'BLOCK_SYNTAX_ERROR',
            section: fenceSection,
            message: `Cú pháp ${fenceLang.toUpperCase()} không hợp lệ trong khối "${fenceSection}": ${err instanceof Error ? err.message : String(err)}`,
            suggestion: 'Kiểm tra thụt lề YAML hoặc dấu ngoặc JSON trong khối này.',
          });
        }
      }
      fenceSection = null;
      buffer = [];
    } else {
      buffer.push(line);
    }
  }

  return { blocks, detectedBlocks, parseErrors };
}

export function isVideoBlueprintMarkdown(markdown: string): boolean {
  return /```(?:yaml|yml|json)\s+blueprint:metadata/i.test(markdown) ||
    (/##\s*A\.\s*Metadata/i.test(markdown) && /blueprintVersion\s*:/i.test(markdown));
}

export function validateBlueprintIntegrity(bp: VideoBlueprint): BlueprintValidationIssue[] {
  const issues: BlueprintValidationIssue[] = [];

  // 1. Version check
  const major = bp.metadata.blueprintVersion.split('.')[0];
  const expectedMajor = BLUEPRINT_SPEC_VERSION.split('.')[0];
  if (major !== expectedMajor) {
    issues.push({
      severity: 'error',
      code: 'UNSUPPORTED_VERSION',
      section: 'metadata',
      message: `Phiên bản Blueprint "${bp.metadata.blueprintVersion}" không tương thích với chuẩn hỗ trợ ${BLUEPRINT_SPEC_VERSION}.`,
      suggestion: `Đổi blueprintVersion thành "${BLUEPRINT_SPEC_VERSION}".`,
    });
  }

  // 2. FPS rules
  if (bp.rendering.fps < bp.validationRules.minFps || bp.rendering.fps > bp.validationRules.maxFps) {
    issues.push({
      severity: 'error',
      code: 'INVALID_FPS',
      section: 'rendering',
      message: `FPS ${bp.rendering.fps} nằm ngoài khoảng cho phép [${bp.validationRules.minFps}, ${bp.validationRules.maxFps}].`,
    });
  }

  // 3. Unique asset IDs & character lookup
  const allAssets = [
    ...bp.assetManifest.characters,
    ...bp.assetManifest.backgrounds,
    ...bp.assetManifest.props,
    ...bp.assetManifest.images,
    ...bp.assetManifest.audio,
    ...bp.assetManifest.fonts,
  ];
  const assetIds = new Set<string>();
  for (const a of allAssets) {
    if (assetIds.has(a.id)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_ASSET_ID',
        section: 'assetManifest',
        message: `Asset ID "${a.id}" bị trùng lặp trong Asset Manifest.`,
        suggestion: 'Mỗi tài nguyên phải có một ID duy nhất.',
      });
    }
    assetIds.add(a.id);
  }

  const charIds = new Set(bp.characters.map((c) => c.id));
  const sceneIds = new Set<string>();
  const sceneActorIds = new Map<string, Set<string>>();
  const scenePropIds = new Map<string, Set<string>>();

  // 4. Scene timing & references
  const tolSec = bp.validationRules.allowOverlapToleranceMs / 1000;
  let prevEnd = 0;

  for (let i = 0; i < bp.scenes.length; i += 1) {
    const sc = bp.scenes[i]!;
    if (sceneIds.has(sc.id)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_SCENE_ID',
        section: 'scenes',
        message: `Scene ID "${sc.id}" bị trùng lặp.`,
      });
    }
    sceneIds.add(sc.id);

    if (sc.endSec <= sc.startSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_SCENE_RANGE',
        section: 'scenes',
        message: `Cảnh ${sc.id} có endSec (${sc.endSec}) <= startSec (${sc.startSec}).`,
      });
    }

    const expectedDur = Number((sc.endSec - sc.startSec).toFixed(3));
    if (Math.abs(expectedDur - sc.durationSec) > 0.15) {
      issues.push({
        severity: 'warning',
        code: 'SCENE_DURATION_DRIFT',
        section: 'scenes',
        message: `Cảnh ${sc.id}: durationSec (${sc.durationSec}s) lệch nhẹ so với endSec - startSec (${expectedDur}s).`,
      });
    }

    if (i > 0 && sc.startSec < prevEnd - tolSec) {
      issues.push({
        severity: bp.validationRules.strictTimestamps ? 'error' : 'warning',
        code: 'SCENE_TIMELINE_OVERLAP',
        section: 'scenes',
        message: `Cảnh ${sc.id} bắt đầu tại ${sc.startSec}s bị chồng lên cảnh trước kết thúc tại ${prevEnd}s.`,
      });
    }
    prevEnd = sc.endSec;

    const aSet = new Set<string>();
    const pSet = new Set<string>();
    for (const ch of sc.characters) {
      aSet.add(ch.actorId);
      aSet.add(ch.characterId);
      if (!charIds.has(ch.characterId)) {
        issues.push({
          severity: 'error',
          code: 'UNKNOWN_CHARACTER_REF',
          section: 'scenes',
          message: `Cảnh ${sc.id} tham chiếu nhân vật "${ch.characterId}" chưa khai báo trong mục D (Characters).`,
          suggestion: `Thêm định nghĩa "${ch.characterId}" vào khối blueprint:characters.`,
        });
      }
    }
    for (const obj of sc.objects) {
      pSet.add(obj.id);
      if (obj.assetId && !assetIds.has(obj.assetId)) {
        issues.push({
          severity: 'warning',
          code: 'UNDECLARED_ASSET_REF',
          section: 'scenes',
          message: `Đạo cụ "${obj.id}" trong cảnh ${sc.id} tham chiếu assetId "${obj.assetId}" chưa có trong Asset Manifest.`,
        });
      }
    }
    sceneActorIds.set(sc.id, aSet);
    scenePropIds.set(sc.id, pSet);
  }

  // 5. Animation track reference integrity
  for (const anim of bp.animations) {
    if (!sceneIds.has(anim.sceneId)) {
      issues.push({
        severity: 'error',
        code: 'UNKNOWN_ANIMATION_SCENE',
        section: 'animations',
        message: `Animation "${anim.id}" tham chiếu cảnh "${anim.sceneId}" không tồn tại.`,
      });
      continue;
    }
    if (anim.endSec < anim.startSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_ANIMATION_RANGE',
        section: 'animations',
        message: `Animation "${anim.id}" có endSec (${anim.endSec}) < startSec (${anim.startSec}).`,
      });
    }
    if (anim.targetType === 'actor') {
      const validActors = sceneActorIds.get(anim.sceneId);
      if (validActors && !validActors.has(anim.targetId)) {
        issues.push({
          severity: 'warning',
          code: 'UNKNOWN_ANIMATION_TARGET',
          section: 'animations',
          message: `Animation "${anim.id}" nhắm tới actor "${anim.targetId}" không có mặt trong cảnh ${anim.sceneId}.`,
        });
      }
    } else if (anim.targetType === 'prop') {
      const validProps = scenePropIds.get(anim.sceneId);
      if (validProps && !validProps.has(anim.targetId)) {
        issues.push({
          severity: 'warning',
          code: 'UNKNOWN_ANIMATION_TARGET',
          section: 'animations',
          message: `Animation "${anim.id}" nhắm tới prop "${anim.targetId}" không có mặt trong cảnh ${anim.sceneId}.`,
        });
      }
    }
  }

  // 6. Audio & Subtitle bounds
  const maxDur = Math.max(bp.metadata.durationSec, prevEnd) + 0.5;
  for (const aud of bp.audio) {
    if (aud.endSec <= aud.startSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_AUDIO_RANGE',
        section: 'audio',
        message: `Audio "${aud.id}" có endSec <= startSec.`,
      });
    }
    if (aud.endSec > maxDur) {
      issues.push({
        severity: 'warning',
        code: 'AUDIO_EXCEEDS_DURATION',
        section: 'audio',
        message: `Audio "${aud.id}" kết thúc tại ${aud.endSec}s vượt quá tổng thời lượng ${bp.metadata.durationSec}s.`,
      });
    }
  }
  for (const sub of bp.subtitles) {
    if (sub.endSec <= sub.startSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_SUBTITLE_RANGE',
        section: 'subtitles',
        message: `Phụ đề "${sub.id}" có endSec <= startSec.`,
      });
    }
  }

  return issues;
}

export function parseAndValidateBlueprint(markdown: string): ParsedBlueprintResult {
  const { blocks, detectedBlocks, parseErrors } = extractBlueprintBlocks(markdown);

  if (parseErrors.length > 0) {
    return {
      valid: false,
      blueprint: null,
      errors: parseErrors,
      warnings: [],
      detectedBlocks,
    };
  }

  const requiredSections = ['metadata', 'globalStyle', 'assetManifest', 'characters', 'scenes', 'rendering'];
  const missingSections = requiredSections.filter((s) => blocks[s] === undefined);
  if (missingSections.length > 0) {
    return {
      valid: false,
      blueprint: null,
      errors: missingSections.map((sec) => ({
        severity: 'error' as const,
        code: 'MISSING_REQUIRED_SECTION',
        section: sec,
        message: `Thiếu khối cấu trúc bắt buộc "${sec}" trong Video Blueprint.`,
        suggestion: `Bổ sung khối \`\`\`yaml blueprint:${sec.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())} \`\`\`.`,
      })),
      warnings: [],
      detectedBlocks,
    };
  }

  const parsed = VideoBlueprintSchema.safeParse({
    metadata: blocks.metadata,
    globalStyle: blocks.globalStyle,
    assetManifest: blocks.assetManifest,
    characters: blocks.characters,
    scenes: blocks.scenes,
    animations: blocks.animations ?? [],
    audio: blocks.audio ?? [],
    subtitles: blocks.subtitles ?? [],
    rendering: blocks.rendering,
    validationRules: blocks.validationRules ?? undefined,
  });

  if (!parsed.success) {
    const schemaErrors: BlueprintValidationIssue[] = parsed.error.issues.map((iss) => ({
      severity: 'error',
      code: 'SCHEMA_VALIDATION_ERROR',
      section: String(iss.path[0] ?? 'blueprint'),
      message: `${iss.path.join('.')}: ${iss.message}`,
      suggestion: 'Kiểm tra lại kiểu dữ liệu và tên trường theo đặc tả A03_VIDEO_BLUEPRINT_SPEC.md.',
    }));
    return {
      valid: false,
      blueprint: null,
      errors: schemaErrors,
      warnings: [],
      detectedBlocks,
    };
  }

  const integrityIssues = validateBlueprintIntegrity(parsed.data);
  const errors = integrityIssues.filter((i) => i.severity === 'error');
  const warnings = integrityIssues.filter((i) => i.severity === 'warning');

  return {
    valid: errors.length === 0,
    blueprint: parsed.data,
    errors,
    warnings,
    detectedBlocks,
  };
}
