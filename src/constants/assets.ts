import type { GarmentType, TShirtColor, TShirtSide } from '../types.ts';

export const ASSETS = {
  brandLogoEmblem: '/src/assets/images/miniba_atelier_logo_emblem_1796045321292.jpg',
  heroAtelier: '/src/assets/images/hero_miniba_atelier_1795422211534.jpg',
  tshirtWhiteFront: '/src/assets/images/mockup_tshirt_white_front_1795422212768.jpg',
  tshirtWhiteBack: '/src/assets/images/mockup_tshirt_white_back_1795422212591.jpg',
  tshirtBlackFront: '/src/assets/images/mockup_tshirt_black_front_1795422212539.jpg',
  tshirtBlackBack: '/src/assets/images/mockup_tshirt_black_back_1795422215074.jpg',
  sweatshirtWhiteFront: '/src/assets/images/mockup_sweatshirt_white_front_1796045312974.jpg',
  sweatshirtWhiteBack: '/src/assets/images/mockup_sweatshirt_white_back_1796045314163.jpg',
  hoodieWhiteFront: '/src/assets/images/mockup_hoodie_white_front_1796045315193.jpg',
  hoodieWhiteBack: '/src/assets/images/mockup_hoodie_white_back_1796045317058.jpg',
  sleeveWhiteCloseup: '/src/assets/images/mockup_sleeve_white_closeup_1796045319574.jpg',
  babyMasalMuslin: '/src/assets/images/baby_masal_muslin_set_1795422210883.jpg',
  babyMasalPike: '/src/assets/images/baby_masal_pike_set_1795422210410.jpg',
  babySheets: '/src/assets/images/baby_cotton_sheets_collection_1795422208993.jpg',
  atelierStory: '/src/assets/images/atelier_craftsmanship_story_1795422211535.jpg',
  readyTshirtEditorial: '/src/assets/images/ready_tshirt_editorial_1795422210527.jpg',
} as const;

export const GARMENT_COLOR_HEX: Record<Exclude<TShirtColor, 'custom'>, string> = {
  white: '#FAFBF8',
  black: '#1F221D',
  'sea-blue': '#2B6E8C',
  red: '#A92B2B',
};

export function resolveGarmentHex(color: TShirtColor, customHex?: string): string {
  if (color === 'custom') {
    return customHex && /^#[0-9a-fA-F]{6}$/.test(customHex) ? customHex : '#587223';
  }
  return GARMENT_COLOR_HEX[color] || GARMENT_COLOR_HEX.white;
}

export function isDarkColorHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

export function getTShirtMockup(
  color: TShirtColor,
  side: TShirtSide
): string {
  if (color === 'black' && (side === 'front' || side === 'back')) {
    return side === 'back' ? ASSETS.tshirtBlackBack : ASSETS.tshirtBlackFront;
  }
  return side === 'back' ? ASSETS.tshirtWhiteBack : ASSETS.tshirtWhiteFront;
}

/**
 * Resolves the real studio flat-lay photograph for every garment type, color, and side.
 * White garments and Black T-shirt Front/Back use native studio photographs directly;
 * all other colors photorealistically dye the real white cotton studio photograph.
 */
export function getGarmentBasePhoto(
  garmentType: GarmentType = 'tshirt',
  color: TShirtColor = 'white',
  side: TShirtSide = 'front'
): { src: string; needsTint: boolean; flipHorizontal: boolean } {
  if (side === 'left-arm' || side === 'right-arm') {
    return {
      src: ASSETS.sleeveWhiteCloseup,
      needsTint: color !== 'white',
      flipHorizontal: side === 'right-arm',
    };
  }

  if (garmentType === 'sweatshirt') {
    return {
      src: side === 'back' ? ASSETS.sweatshirtWhiteBack : ASSETS.sweatshirtWhiteFront,
      needsTint: color !== 'white',
      flipHorizontal: false,
    };
  }

  if (garmentType === 'hoodie') {
    return {
      src: side === 'back' ? ASSETS.hoodieWhiteBack : ASSETS.hoodieWhiteFront,
      needsTint: color !== 'white',
      flipHorizontal: false,
    };
  }

  // T-Shirt: White & Black Front/Back have native studio flat-lay photography
  if (color === 'black') {
    return {
      src: side === 'back' ? ASSETS.tshirtBlackBack : ASSETS.tshirtBlackFront,
      needsTint: false,
      flipHorizontal: false,
    };
  }

  return {
    src: side === 'back' ? ASSETS.tshirtWhiteBack : ASSETS.tshirtWhiteFront,
    needsTint: color !== 'white',
    flipHorizontal: false,
  };
}

export interface PrintZoneRect {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

/**
 * Printable area overlays mapped precisely to each real studio flat-lay garment photograph.
 */
export const PRINT_ZONE_BOUNDS: Record<TShirtSide, PrintZoneRect> = {
  front: { leftPct: 30, topPct: 31, widthPct: 40, heightPct: 40 },
  back: { leftPct: 30, topPct: 28, widthPct: 40, heightPct: 42 },
  'left-arm': { leftPct: 37, topPct: 24, widthPct: 26, heightPct: 50 },
  'right-arm': { leftPct: 37, topPct: 24, widthPct: 26, heightPct: 50 },
};

export function getPrintZoneBounds(
  garmentType: GarmentType = 'tshirt',
  side: TShirtSide = 'front'
): PrintZoneRect {
  if (side === 'left-arm' || side === 'right-arm') {
    return { leftPct: 37, topPct: 24, widthPct: 26, heightPct: 50 };
  }
  if (garmentType === 'hoodie') {
    return side === 'front'
      ? { leftPct: 31, topPct: 34, widthPct: 38, heightPct: 26 }
      : { leftPct: 30, topPct: 37, widthPct: 40, heightPct: 37 };
  }
  if (garmentType === 'sweatshirt') {
    return side === 'front'
      ? { leftPct: 30, topPct: 30, widthPct: 40, heightPct: 40 }
      : { leftPct: 30, topPct: 26, widthPct: 40, heightPct: 44 };
  }
  return PRINT_ZONE_BOUNDS[side];
}
