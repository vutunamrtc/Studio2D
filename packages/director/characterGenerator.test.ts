import { describe, expect, it } from 'vitest';
import { generateProceduralCharacter } from './characterGenerator.js';
import { compileMarkdownScript } from './mdParser.js';

describe('Procedural Character & Outfit Generator', () => {
  it('generates deterministic outfits & distinct shirt colors for multiple characters', () => {
    const used1 = new Set<string>();
    const a1 = generateProceduralCharacter({
      id: 'minh',
      name: 'Minh',
      gender: 'male',
      style: 'bean-cartoon',
      voice: 'auto',
      usedShirtColors: used1,
    });
    const b1 = generateProceduralCharacter({
      id: 'lan',
      name: 'Lan',
      gender: 'female',
      style: 'bean-cartoon',
      voice: 'auto',
      usedShirtColors: used1,
    });

    const used2 = new Set<string>();
    const a2 = generateProceduralCharacter({
      id: 'minh',
      name: 'Minh',
      gender: 'male',
      style: 'bean-cartoon',
      voice: 'auto',
      usedShirtColors: used2,
    });

    expect(a1).toEqual(a2);
    expect(a1.appearance.shirtColor).not.toBe(b1.appearance.shirtColor);
    expect(['bob', 'ponytail', 'bun', 'curly', 'side-part']).toContain(b1.appearance.hairStyle);
  });

  it('infers role-appropriate outfits from name/role hints and compiles .md scripts cleanly', () => {
    const doctor = generateProceduralCharacter({
      id: 'bac-si-hung',
      name: 'Bác sĩ Hùng',
      gender: 'male',
      style: 'bean-cartoon',
      voice: 'auto',
    });
    expect(doctor.appearance.topStyle).toBe('lab-coat');

    const md = `# Test
[9:16]
## Cảnh 1
Bác sĩ Hùng (vui): Hôm nay trời rất đẹp!
Lan (ngạc nhiên): Thật vậy sao?`;
    const compiled = compileMarkdownScript(md);
    expect(compiled.characters.length).toBe(2);
    expect(compiled.characters[0]!.appearance.shirtColor).not.toBe(compiled.characters[1]!.appearance.shirtColor);
  });
});
