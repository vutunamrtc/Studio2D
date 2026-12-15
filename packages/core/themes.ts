import type { ThemePack } from './schemas.js';

export const THEME_PACKS: Record<string, ThemePack> = {
  'science-lab': {
    id: 'science-lab',
    name: 'Phòng thí nghiệm (Science Lab)',
    description: 'Bàn gỗ sồi ấm, đèn sợi đốt vàng hổ phách, tia tĩnh điện và Selective Bloom.',
    colors: {
      primary: '#FFD166',
      accent: '#06D6A0',
      background: '#0F131C',
      fog: '#141925',
      floor: '#4A3324',
      wall: '#1E2534',
      captionStroke: '#090B10',
      captionHighlight: '#FFD166',
    },
    lighting: {
      ambient: 0.36,
      hemiSky: '#8FA8D6',
      hemiGround: '#3E2718',
      hemiIntensity: 0.72,
      keyColor: '#FFE4B5',
      keyIntensity: 1.75,
      rimColor: '#56CFE1',
      rimIntensity: 0.9,
    },
    postprocessing: {
      bloomIntensity: 1.15,
      bloomThreshold: 0.95,
      dofFocusDistance: 5.2,
      vignette: 0.45,
    },
  },
  'modern-office': {
    id: 'modern-office',
    name: 'Văn phòng hiện đại (Modern Office)',
    description: 'Ánh sáng ban ngày trung tính, gỗ sáng, màn hình và không gian làm việc gọn gàng.',
    colors: {
      primary: '#38BDF8',
      accent: '#F59E0B',
      background: '#161C28',
      fog: '#1A2230',
      floor: '#7C6248',
      wall: '#D8DEE9',
      captionStroke: '#0B0F17',
      captionHighlight: '#38BDF8',
    },
    lighting: {
      ambient: 0.52,
      hemiSky: '#DCEBFF',
      hemiGround: '#59483B',
      hemiIntensity: 0.95,
      keyColor: '#FFF6E5',
      keyIntensity: 1.9,
      rimColor: '#93C5FD',
      rimIntensity: 0.65,
    },
    postprocessing: {
      bloomIntensity: 0.65,
      bloomThreshold: 1.1,
      dofFocusDistance: 5.8,
      vignette: 0.28,
    },
  },
  'night-workshop': {
    id: 'night-workshop',
    name: 'Xưởng đêm (Night Workshop)',
    description: 'Tương phản cao giữa ánh đèn bàn hổ phách và nền xanh đêm điện ảnh.',
    colors: {
      primary: '#FB923C',
      accent: '#38BDF8',
      background: '#090C14',
      fog: '#0D121F',
      floor: '#35261D',
      wall: '#151B28',
      captionStroke: '#05070C',
      captionHighlight: '#FBBF24',
    },
    lighting: {
      ambient: 0.26,
      hemiSky: '#4A6FA5',
      hemiGround: '#2A1A12',
      hemiIntensity: 0.55,
      keyColor: '#FFD199',
      keyIntensity: 1.55,
      rimColor: '#38BDF8',
      rimIntensity: 1.1,
    },
    postprocessing: {
      bloomIntensity: 1.35,
      bloomThreshold: 0.88,
      dofFocusDistance: 4.8,
      vignette: 0.55,
    },
  },
  'minimalist-stage': {
    id: 'minimalist-stage',
    name: 'Sân khấu tối giản (Infographic)',
    description: 'Cyclorama xám than mượt, viền sáng Rim Light tập trung tuyệt đối vào nhân vật & số liệu.',
    colors: {
      primary: '#F59E0B',
      accent: '#22D3EE',
      background: '#0C0F16',
      fog: '#0C0F16',
      floor: '#1C2230',
      wall: '#121722',
      captionStroke: '#07090E',
      captionHighlight: '#F59E0B',
    },
    lighting: {
      ambient: 0.42,
      hemiSky: '#B8C7E0',
      hemiGround: '#1E2430',
      hemiIntensity: 0.8,
      keyColor: '#FFF1D6',
      keyIntensity: 1.65,
      rimColor: '#22D3EE',
      rimIntensity: 1.0,
    },
    postprocessing: {
      bloomIntensity: 0.9,
      bloomThreshold: 1.0,
      dofFocusDistance: 5.5,
      vignette: 0.38,
    },
  },
  'warm-diorama': {
    id: 'warm-diorama',
    name: 'Xưởng gỗ Diorama (Warm Explainer)',
    description: 'Phòng gỗ sồi ấm, giấy dán tường kẻ sọc cổ điển, đèn hổ phách rực rỡ và phố đêm trăng sáng.',
    colors: {
      primary: '#FFB703',
      accent: '#38BDF8',
      background: '#0A1026',
      fog: '#0C1430',
      floor: '#7C4B24',
      wall: '#3E4C5E',
      captionStroke: '#000000',
      captionHighlight: '#FFFFFF',
    },
    lighting: {
      ambient: 0.42,
      hemiSky: '#90B4E8',
      hemiGround: '#5A3418',
      hemiIntensity: 0.78,
      keyColor: '#FFDCA8',
      keyIntensity: 1.95,
      rimColor: '#60A5FA',
      rimIntensity: 0.82,
    },
    postprocessing: {
      bloomIntensity: 1.25,
      bloomThreshold: 0.88,
      dofFocusDistance: 5.2,
      vignette: 0.42,
    },
  },
};

export const THEME_PACK_LIST: ThemePack[] = Object.values(THEME_PACKS);

export function getThemePack(themeId?: string): ThemePack {
  if (!themeId) return THEME_PACKS['science-lab']!;
  const normalized = themeId.trim().toLowerCase();
  if (normalized === 'studio' || normalized === 'lab') return THEME_PACKS['science-lab']!;
  if (normalized === 'office') return THEME_PACKS['modern-office']!;
  if (normalized === 'night') return THEME_PACKS['night-workshop']!;
  if (normalized === 'infographic') return THEME_PACKS['minimalist-stage']!;
  if (normalized === 'diorama' || normalized === 'explainer' || normalized === 'vintage-workshop') {
    return THEME_PACKS['warm-diorama']!;
  }
  return THEME_PACKS[normalized] ?? THEME_PACKS['science-lab']!;
}
