import {
  createPrng,
  hashStringToSeed,
  type Accessory,
  type AgeGroup,
  type Character,
  type CharacterStyle,
  type HairStyle,
  type TopStyle,
} from '../core/index.js';

const SKIN_TONES = ['#F6C99E', '#F3D2B3', '#E8B88A', '#FDE2C8', '#D9A06C'] as const;
const HAIR_COLORS = ['#1E1B18', '#451A03', '#78350F', '#92400E', '#334155'] as const;
const ELDER_HAIR_COLORS = ['#CBD5E1', '#94A3B8', '#E2E8F0'] as const;
const SHIRT_PALETTE = [
  '#1D4ED8',
  '#DC2626',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#EA580C',
  '#0F766E',
] as const;
const PANTS_PALETTE = ['#1E293B', '#334155', '#0F172A', '#3F3F46', '#1E3A5F', '#475569'] as const;
const HAT_COLORS = ['#DC2626', '#2563EB', '#059669', '#D97706', '#7C3AED', '#0F172A'] as const;
const SCARF_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899'] as const;

const MALE_HAIR_STYLES: readonly HairStyle[] = ['short', 'spiky', 'side-part', 'curly'];
const FEMALE_HAIR_STYLES: readonly HairStyle[] = ['bob', 'ponytail', 'bun', 'curly', 'side-part'];
const GENERAL_TOPS: readonly TopStyle[] = ['tshirt', 'hoodie', 'dress-shirt', 'vest', 'apron'];
const GENERAL_ACCESSORIES: readonly Accessory[] = ['none', 'glasses', 'headset', 'tie', 'scarf', 'bowtie'];

export interface GenerateCharacterInput {
  id: string;
  name: string;
  gender: 'male' | 'female';
  style: CharacterStyle;
  voice: string;
  roleHint?: string;
  usedShirtColors?: Set<string>;
}

function normalizeHint(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function inferAgeGroup(hint: string): AgeGroup | undefined {
  if (/(^|\b)(ong|ba|cu|lao|gia|elder)(\b|$)/.test(hint)) return 'elder';
  if (/(^|\b)(be|nhoc|em|kid|con)(\b|$)/.test(hint)) return 'kid';
  if (/(^|\b)(hoc sinh|sinh vien|teen|ban tre)(\b|$)/.test(hint)) return 'teen';
  return undefined;
}

/**
 * Sinh ngoại hình, trang phục, kiểu tóc và phụ kiện 2.5D tất định (deterministic)
 * dựa trên tên, giới tính, vai trò và bảng màu không trùng lặp trong cùng kịch bản.
 */
export function generateProceduralCharacter(input: GenerateCharacterInput): Character {
  const hint = normalizeHint(`${input.name} ${input.roleHint ?? ''}`);
  const rng = createPrng(hashStringToSeed(`${input.id}:${input.name}:${input.roleHint ?? ''}`));

  const ageGroup: AgeGroup = inferAgeGroup(hint) ?? rng.pick(['teen', 'adult', 'adult', 'adult'] as const);

  const headColor = rng.pick(SKIN_TONES);
  const hairColor = ageGroup === 'elder' ? rng.pick(ELDER_HAIR_COLORS) : rng.pick(HAIR_COLORS);

  const availableShirts = input.usedShirtColors
    ? SHIRT_PALETTE.filter((c) => !input.usedShirtColors!.has(c))
    : [...SHIRT_PALETTE];
  const shirtColor = rng.pick(availableShirts.length > 0 ? availableShirts : SHIRT_PALETTE);
  input.usedShirtColors?.add(shirtColor);

  const pantsColor = rng.pick(PANTS_PALETTE);
  const hatColor = rng.pick(HAT_COLORS);
  const scarfColor = rng.pick(SCARF_COLORS);

  let hairStyle: HairStyle = input.gender === 'female' ? rng.pick(FEMALE_HAIR_STYLES) : rng.pick(MALE_HAIR_STYLES);
  if (ageGroup === 'elder' && input.gender === 'male' && rng.next() < 0.35) {
    hairStyle = 'bald';
  }

  let topStyle: TopStyle = rng.pick(GENERAL_TOPS);
  let hat: Character['appearance']['hat'] = 'none';
  let accessory: Accessory = rng.pick(GENERAL_ACCESSORIES);
  let glasses = accessory === 'glasses';

  // Role-based smart overrides
  if (/(bac si|y ta|duoc si|doctor|nurse|lab|khoa hoc|phat minh|ky su)/.test(hint)) {
    topStyle = /(phat minh|ky su)/.test(hint) && rng.next() < 0.4 ? 'apron' : 'lab-coat';
    accessory = rng.next() < 0.65 ? 'glasses' : 'tie';
    glasses = accessory === 'glasses';
  } else if (/(cong so|van phong|sep|giam doc|office|nhan vien|mc|phong vien)/.test(hint)) {
    topStyle = rng.next() < 0.5 ? 'dress-shirt' : 'vest';
    accessory = input.gender === 'male' ? (rng.next() < 0.7 ? 'tie' : 'glasses') : rng.next() < 0.5 ? 'scarf' : 'glasses';
    glasses = accessory === 'glasses';
  } else if (/(dau bep|quan|ban hang|tho|shipper|giao hang)/.test(hint)) {
    topStyle = 'apron';
    hat = rng.next() < 0.55 ? 'cap' : 'none';
  } else if (/(nong dan|que|truyen thong|ao dai|ao ba ba)/.test(hint)) {
    topStyle = input.gender === 'female' && rng.next() < 0.6 ? 'ao-dai' : 'ao-ba-ba';
    hat = rng.next() < 0.7 ? 'non-la' : 'none';
    accessory = 'none';
    glasses = false;
  } else if (/(streamer|gamer|nhac|podcast|dev|lap trinh)/.test(hint)) {
    topStyle = 'hoodie';
    accessory = 'headset';
    hat = rng.next() < 0.3 ? 'beanie' : 'none';
  } else if (/(hoc sinh|sinh vien)/.test(hint)) {
    topStyle = rng.next() < 0.5 ? 'dress-shirt' : 'hoodie';
    accessory = rng.next() < 0.45 ? 'glasses' : 'scarf';
    glasses = accessory === 'glasses';
  } else {
    // General variety: 35% chance to wear a cap/beanie
    if (rng.next() < 0.35) {
      hat = rng.pick(['cap', 'beanie'] as const);
    }
  }

  return {
    id: input.id,
    name: input.name.trim(),
    gender: input.gender,
    style: input.style,
    voice: input.voice,
    appearance: {
      headColor,
      shirtColor,
      pantsColor,
      outlineColor: '#111827',
      hat,
      hatColor,
      glasses,
      stickerOutline: true,
      ageGroup,
      hairStyle,
      hairColor,
      topStyle,
      accessory,
      scarfColor,
      apronColor: topStyle === 'lab-coat' ? '#F8FAFC' : '#FEF3C7',
    },
  };
}
