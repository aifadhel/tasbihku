export type CardFormat = 'feed' | 'story' | 'square';
export type CardTheme = 'emerald' | 'parchment';

export interface CardPalette {
  bg: string;
  panel: string;
  footerBg: string;
  badgeBg: string;
  arabic: string;
  latin: string;
  translation: string;
  reference: string;
  textPrimary: string;
  textSecondary: string;
  gold: string;
  emerald: string;
  qrDark: string;
  qrLight: string;
  hairline: string;
  innerHairline: string;
  surfaceBorder: string;
}

export interface CardGeometry {
  width: number;
  height: number;
  matteInset: number;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  cardRadius: number;
  padX: number;
  contentWidth: number;
  headerY: number;
  dividerY: number;
  bodyTop: number;
  footerBottom: number;
  qrMaxSide: number;
  heroPreset: readonly [number, number, number];
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export const CARD_PALETTES: Record<CardTheme, CardPalette> = {
  emerald: {
    bg: '#08110c',
    panel: '#0f2018',
    footerBg: '#0a1610',
    badgeBg: '#172d23',
    arabic: '#dcc48c',
    latin: '#b7d4c5',
    translation: '#c5cfc8',
    reference: '#9ca8a1',
    textPrimary: '#e1e3df',
    textSecondary: '#c5cfc8',
    gold: '#dcc48c',
    emerald: '#8cd6b5',
    qrDark: '#0e1b15',
    qrLight: '#f4efe2',
    hairline: 'rgba(220, 196, 140, 0.34)',
    innerHairline: 'rgba(140, 214, 181, 0.22)',
    surfaceBorder: 'rgba(220, 196, 140, 0.28)'
  },
  parchment: {
    bg: '#e2d7be',
    panel: '#f6f1e4',
    footerBg: '#ece4d0',
    badgeBg: '#e0d5bc',
    arabic: '#132a20',
    latin: '#3f5048',
    translation: '#2a4136',
    reference: '#4a5c53',
    textPrimary: '#132a20',
    textSecondary: '#2a4136',
    gold: '#5e400b',
    emerald: '#16523b',
    qrDark: '#0e1b15',
    qrLight: '#ffffff',
    hairline: 'rgba(94, 64, 11, 0.30)',
    innerHairline: 'rgba(22, 82, 59, 0.18)',
    surfaceBorder: 'rgba(22, 82, 59, 0.28)'
  }
};

export const CARD_PALETTE = CARD_PALETTES.emerald;

export const CARD_FORMATS: Record<CardFormat, CardGeometry> = {
  feed: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    matteInset: 28,
    cardX: 52,
    cardY: 52,
    cardW: 976,
    cardH: 1246,
    cardRadius: 24,
    padX: 68,
    contentWidth: 840,
    headerY: 124,
    dividerY: 178,
    bodyTop: 206,
    footerBottom: 1262,
    qrMaxSide: 440,
    heroPreset: [84, 35, 25]
  },
  story: {
    width: CARD_WIDTH,
    height: 1920,
    matteInset: 36,
    cardX: 60,
    cardY: 248,
    cardW: 960,
    cardH: 1380,
    cardRadius: 28,
    padX: 68,
    contentWidth: 824,
    headerY: 318,
    dividerY: 374,
    bodyTop: 408,
    footerBottom: 1594,
    qrMaxSide: 440,
    heroPreset: [92, 36, 26]
  },
  square: {
    width: CARD_WIDTH,
    height: 1080,
    matteInset: 26,
    cardX: 48,
    cardY: 48,
    cardW: 984,
    cardH: 984,
    cardRadius: 24,
    padX: 64,
    contentWidth: 856,
    headerY: 112,
    dividerY: 160,
    bodyTop: 184,
    footerBottom: 998,
    qrMaxSide: 440,
    heroPreset: [74, 32, 24]
  }
};

export const CARD_FONTS = {
  arabic: '"Amiri Quran", "Amiri", "Traditional Arabic", serif',
  sans: '"Google Sans Flex Variable", "Google Sans Flex", system-ui, sans-serif'
} as const;
