import type {
  PhotoSizeId,
  PhotoFinishId,
  PhotoColorMode,
  PosterSizeId,
  PosterMaterialId,
  PosterColorMode,
  PosterFinishingId,
  PrintPreferences,
} from '../types';

export interface PhotoSizeOption {
  id: PhotoSizeId;
  label: string;
  dimensions: string;
  guidePrice: number;
  hint: string;
}

export interface PhotoFinishOption {
  id: PhotoFinishId;
  label: string;
  shortLabel: string;
  surchargePerCopy: number;
}

export interface PosterSizeOption {
  id: PosterSizeId;
  label: string;
  dimensions: string;
  category: 'poster' | 'banner';
  guidePrice: number;
  hint: string;
}

export interface PosterMaterialOption {
  id: PosterMaterialId;
  label: string;
  shortLabel: string;
  hint: string;
  multiplier: number;
}

export interface PosterFinishingOption {
  id: PosterFinishingId;
  label: string;
  shortLabel: string;
  surchargePerCopy: number;
}

export const PHOTO_SIZES: PhotoSizeOption[] = [
  { id: 'passport', label: 'Passport Set (4 pcs)', dimensions: '35 × 45 mm', guidePrice: 40, hint: 'IDs & forms' },
  { id: '4x6', label: '4 × 6 in Standard', dimensions: '10 × 15 cm', guidePrice: 15, hint: 'Classic album' },
  { id: '5x7', label: '5 × 7 in Desk Frame', dimensions: '13 × 18 cm', guidePrice: 30, hint: 'Table frames' },
  { id: '8x10', label: '8 × 10 in Portrait', dimensions: '20 × 25 cm', guidePrice: 60, hint: 'Wall portraits' },
  { id: 'a4_glossy', label: 'A4 Full Glossy', dimensions: '210 × 297 mm', guidePrice: 90, hint: 'Project covers' },
  { id: 'a3_art', label: 'A3 Fine Art Print', dimensions: '297 × 420 mm', guidePrice: 180, hint: 'Showcase prints' },
];

export const PHOTO_FINISHES: PhotoFinishOption[] = [
  { id: 'none', label: 'No Lamination', shortLabel: 'None', surchargePerCopy: 0 },
  { id: 'gloss_lam', label: 'Gloss Laminate', shortLabel: 'Gloss Lam', surchargePerCopy: 15 },
  { id: 'matte_lam', label: 'Matte Laminate', shortLabel: 'Matte Lam', surchargePerCopy: 20 },
];

export const PHOTO_COLOR_MODES: { id: PhotoColorMode; label: string; shortLabel: string; multiplier: number }[] = [
  { id: 'color', label: 'Color Photo', shortLabel: 'Color', multiplier: 1.0 },
  { id: 'bw', label: 'B&W Classic', shortLabel: 'B&W', multiplier: 0.75 },
];

export const POSTER_SIZES: PosterSizeOption[] = [
  { id: 'a3', label: 'A3 Poster', dimensions: '11.7 × 16.5 in', category: 'poster', guidePrice: 45, hint: 'Noticeboards' },
  { id: 'a2', label: 'A2 Poster', dimensions: '16.5 × 23.4 in', category: 'poster', guidePrice: 90, hint: 'Room & studio' },
  { id: 'a1', label: 'A1 Wall Poster', dimensions: '23.4 × 33.1 in', category: 'poster', guidePrice: 180, hint: 'Presentations' },
  { id: 'a0', label: 'A0 Research Chart', dimensions: '33.1 × 46.8 in', category: 'poster', guidePrice: 320, hint: 'Symposiums' },
  { id: 'banner_3x2', label: '3 × 2 ft Banner', dimensions: '36 × 24 in', category: 'banner', guidePrice: 240, hint: 'Club desks' },
  { id: 'banner_6x3', label: '6 × 3 ft Event Banner', dimensions: '72 × 36 in', category: 'banner', guidePrice: 540, hint: 'Stage & stalls' },
  { id: 'banner_10x4', label: '10 × 4 ft Mega Banner', dimensions: '120 × 48 in', category: 'banner', guidePrice: 1200, hint: 'Gates & backdrops' },
];

export const POSTER_MATERIALS: PosterMaterialOption[] = [
  { id: 'matte_bond', label: 'Matte Bond Paper', shortLabel: 'Matte Bond', hint: '120 GSM · CAD & charts', multiplier: 1.0 },
  { id: 'glossy_stock', label: 'Glossy Poster Stock', shortLabel: 'Gloss Stock', hint: '170 GSM · Vivid graphics', multiplier: 1.25 },
  { id: 'foam_board', label: 'Rigid Foam Board', shortLabel: 'Foam Board', hint: '5 mm mount · Standees', multiplier: 2.1 },
  { id: 'flex_vinyl', label: 'Flex Vinyl Banner', shortLabel: 'Flex Vinyl', hint: 'Waterproof · Outdoor fests', multiplier: 1.35 },
  { id: 'canvas_cloth', label: 'Canvas / Satin Cloth', shortLabel: 'Canvas', hint: 'Reusable stage backdrops', multiplier: 1.9 },
];

export const POSTER_COLOR_MODES: { id: PosterColorMode; label: string; shortLabel: string; multiplier: number }[] = [
  { id: 'color', label: 'Full Color', shortLabel: 'Color', multiplier: 1.0 },
  { id: 'bw', label: 'B&W Draft', shortLabel: 'B&W', multiplier: 0.65 },
];

export const POSTER_FINISHINGS: PosterFinishingOption[] = [
  { id: 'rolled', label: 'Rolled Tube', shortLabel: 'Rolled', surchargePerCopy: 15 },
  { id: 'eyelets', label: 'Brass Eyelets', shortLabel: 'Eyelets', surchargePerCopy: 30 },
  { id: 'trimmed', label: 'Edge Trimmed', shortLabel: 'Trimmed', surchargePerCopy: 0 },
  { id: 'laminated', label: 'Laminated', shortLabel: 'Laminate', surchargePerCopy: 45 },
];

export function getPhotoSizeOption(id?: PhotoSizeId): PhotoSizeOption {
  return PHOTO_SIZES.find((s) => s.id === id) || PHOTO_SIZES[1]; // default 4x6
}

export function getPhotoFinishOption(id?: PhotoFinishId): PhotoFinishOption {
  return PHOTO_FINISHES.find((f) => f.id === id) || PHOTO_FINISHES[0]; // default none
}

export function getPhotoColorModeOption(id?: PhotoColorMode) {
  return PHOTO_COLOR_MODES.find((c) => c.id === id) || PHOTO_COLOR_MODES[0]; // default color
}

export function getPosterSizeOption(id?: PosterSizeId): PosterSizeOption {
  return POSTER_SIZES.find((s) => s.id === id) || POSTER_SIZES[0]; // default A3
}

export function getPosterMaterialOption(id?: PosterMaterialId): PosterMaterialOption {
  return POSTER_MATERIALS.find((m) => m.id === id) || POSTER_MATERIALS[1]; // default glossy stock
}

export function getPosterColorModeOption(id?: PosterColorMode) {
  return POSTER_COLOR_MODES.find((c) => c.id === id) || POSTER_COLOR_MODES[0]; // default color
}

export function getPosterFinishingOption(id?: PosterFinishingId): PosterFinishingOption {
  return POSTER_FINISHINGS.find((f) => f.id === id) || POSTER_FINISHINGS[0]; // default rolled
}

export function formatPreferenceSummary(preferences: PrintPreferences): string {
  if (preferences.printType === 'photo') {
    const size = getPhotoSizeOption(preferences.photoSize);
    const finish = getPhotoFinishOption(preferences.photoFinish);
    const tone = getPhotoColorModeOption(preferences.photoColorMode);
    return `${size.label} · ${tone.shortLabel} · ${finish.id === 'none' ? 'No Laminate' : finish.shortLabel}`;
  }
  if (preferences.printType === 'poster') {
    const size = getPosterSizeOption(preferences.posterSize);
    const mat = getPosterMaterialOption(preferences.posterMaterial);
    const tone = getPosterColorModeOption(preferences.posterColorMode);
    const fin = getPosterFinishingOption(preferences.posterFinishing);
    return `${size.label} · ${mat.shortLabel} · ${tone.shortLabel} · ${fin.shortLabel}`;
  }
  const bindingLabel =
    preferences.binding === 'none'
      ? 'No Binding'
      : preferences.binding === 'spiral'
      ? 'Spiral Bound'
      : 'Corner Staple';
  return `${preferences.format} · ${preferences.printType.toUpperCase()} · ${bindingLabel}`;
}

export function getAdditionalFeeLabel(preferences: PrintPreferences): string {
  if (preferences.printType === 'photo') {
    const finish = getPhotoFinishOption(preferences.photoFinish);
    return finish.id === 'none' ? 'Photo finishing' : `${finish.label} fee`;
  }
  if (preferences.printType === 'poster') {
    const finishing = getPosterFinishingOption(preferences.posterFinishing);
    return `${finishing.label} fee`;
  }
  if (preferences.binding === 'spiral') return 'Spiral binding fee';
  if (preferences.binding === 'staple') return 'Corner staple fee';
  return 'Finishing fee';
}
