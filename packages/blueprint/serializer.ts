import { stringify as stringifyYaml } from 'yaml';
import type { VideoBlueprint } from './schema.js';

function yamlBlock(tag: string, data: unknown): string {
  const body = stringifyYaml(data, { lineWidth: 110 }).trimEnd();
  return `\`\`\`yaml blueprint:${tag}\n${body}\n\`\`\``;
}

/**
 * Serializes a VideoBlueprint object into the standardized, versioned,
 * human-readable and machine-parseable `video-blueprint.md` format.
 */
export function serializeBlueprintToMarkdown(blueprint: VideoBlueprint): string {
  const sections: string[] = [
    `# Video Blueprint — ${blueprint.metadata.title}`,
    '',
    `> **Spec:** \`studio2d-blueprint/${blueprint.metadata.blueprintVersion}\` · **Project:** \`${blueprint.metadata.projectName}\` · **Duration:** \`${blueprint.metadata.durationSec.toFixed(2)}s\` · **Format:** \`${blueprint.metadata.width}x${blueprint.metadata.height} @ ${blueprint.metadata.fps}fps (${blueprint.metadata.aspectRatio})\``,
    '',
    '## A. Metadata',
    '',
    yamlBlock('metadata', blueprint.metadata),
    '',
    '## B. Global Style',
    '',
    yamlBlock('global_style', blueprint.globalStyle),
    '',
    '## C. Asset Manifest',
    '',
    yamlBlock('asset_manifest', blueprint.assetManifest),
    '',
    '## D. Character Definitions',
    '',
    yamlBlock('characters', blueprint.characters),
    '',
    '## E. Scene Definitions',
    '',
    yamlBlock('scenes', blueprint.scenes),
    '',
    '## F. Animation Timeline',
    '',
    yamlBlock('animations', blueprint.animations),
    '',
    '## G. Audio Timeline',
    '',
    yamlBlock('audio', blueprint.audio),
    '',
    '## H. Subtitle Timeline',
    '',
    yamlBlock('subtitles', blueprint.subtitles),
    '',
    '## I. Rendering Configuration',
    '',
    yamlBlock('rendering', blueprint.rendering),
    '',
    '## J. Validation Rules',
    '',
    yamlBlock('validation_rules', blueprint.validationRules),
    '',
  ];

  return sections.join('\n');
}
