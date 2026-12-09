export type AppThemeMode = 'tasbih' | 'habit';

export type CustomizerTokens = {
  seedHue: number;
  seedChroma: number;
  radiusBase: number;
  density: number;
  fontScale: number;
  motionScale: number;
};

export interface ModeThemeProfile {
  preset?: string;
  tokens?: Record<string, number>;
  customCss?: string;
}

export interface ThemeProfileState extends ModeThemeProfile {
  modes?: Partial<Record<AppThemeMode, ModeThemeProfile>>;
}

export const DEFAULT_CUSTOMIZER: CustomizerTokens = {
  seedHue: 158,
  seedChroma: 0.08,
  radiusBase: 16,
  density: 1,
  fontScale: 1,
  motionScale: 1
};

export const THEME_PRESETS: Record<string, CustomizerTokens> = {
  emerald: { ...DEFAULT_CUSTOMIZER },
  ocean: { seedHue: 205, seedChroma: 0.09, radiusBase: 14, density: 1, fontScale: 1, motionScale: 1 },
  gold: { seedHue: 78, seedChroma: 0.09, radiusBase: 16, density: 1, fontScale: 1, motionScale: 1 },
  amethyst: { seedHue: 292, seedChroma: 0.09, radiusBase: 16, density: 1, fontScale: 1, motionScale: 1 },
  rose: { seedHue: 12, seedChroma: 0.09, radiusBase: 16, density: 1, fontScale: 1, motionScale: 1 },
  compact: { seedHue: 158, seedChroma: 0.07, radiusBase: 12, density: 0.9, fontScale: 0.95, motionScale: 0.8 }
};

export const MODE_DEFAULT_PRESET: Record<AppThemeMode, string> = {
  tasbih: 'emerald',
  habit: 'ocean'
};

export const CUSTOMIZER_PRESET_SPECS = [
  { id: 'emerald', key: 'customizer_preset_emerald', swatch: 'oklch(0.84 0.08 158)' },
  { id: 'ocean', key: 'customizer_preset_ocean', swatch: 'oklch(0.84 0.09 205)' },
  { id: 'gold', key: 'customizer_preset_gold', swatch: 'oklch(0.84 0.09 78)' },
  { id: 'amethyst', key: 'customizer_preset_amethyst', swatch: 'oklch(0.84 0.09 292)' },
  { id: 'rose', key: 'customizer_preset_rose', swatch: 'oklch(0.84 0.09 12)' },
  { id: 'compact', key: 'customizer_preset_compact', swatch: 'oklch(0.84 0.07 158)' }
] as const;

export const CUSTOMIZER_URL_PARAMS = ['hue', 'chroma', 'radius', 'density', 'fontScale', 'motionScale'] as const;

export const getModeDefaultPreset = (mode: AppThemeMode = 'tasbih'): string => MODE_DEFAULT_PRESET[mode];

export const getModeDefaultTokens = (mode: AppThemeMode = 'tasbih'): CustomizerTokens => ({
  ...(THEME_PRESETS[MODE_DEFAULT_PRESET[mode]] ?? DEFAULT_CUSTOMIZER)
});

function hasProfileData(entry?: ModeThemeProfile): boolean {
  if (!entry) return false;
  return Boolean(entry.preset || (entry.tokens && Object.keys(entry.tokens).length > 0) || entry.customCss?.trim());
}

export function getModeThemeProfile(
  profile: ThemeProfileState | undefined,
  mode: AppThemeMode = 'tasbih'
): ModeThemeProfile | undefined {
  if (!profile) return undefined;
  if (profile.modes) {
    const entry = profile.modes[mode];
    return hasProfileData(entry) ? entry : undefined;
  }
  if (mode === 'tasbih' && hasProfileData(profile)) {
    const legacy: ModeThemeProfile = {};
    if (profile.preset !== undefined) legacy.preset = profile.preset;
    if (profile.tokens !== undefined) legacy.tokens = profile.tokens;
    if (profile.customCss !== undefined) legacy.customCss = profile.customCss;
    return legacy;
  }
  return undefined;
}

export function setModeThemeProfile(
  profile: ThemeProfileState | undefined,
  mode: AppThemeMode,
  next: ModeThemeProfile | undefined
): ThemeProfileState | undefined {
  const modes: Partial<Record<AppThemeMode, ModeThemeProfile>> = {};
  for (const m of ['tasbih', 'habit'] as const) {
    const existing = m === mode ? next : getModeThemeProfile(profile, m);
    if (hasProfileData(existing) && existing) {
      modes[m] = existing;
    }
  }
  return Object.keys(modes).length > 0 ? { modes } : undefined;
}

export function resolveModePreviewTokens(
  profile: ThemeProfileState | undefined,
  mode: AppThemeMode = 'tasbih'
): CustomizerTokens {
  const base = getModeDefaultTokens(mode);
  const entry = getModeThemeProfile(profile, mode);
  if (!entry) return base;
  const presetObj = entry.preset ? (THEME_PRESETS[entry.preset] ?? {}) : {};
  const merged = { ...base, ...presetObj };
  if (entry.tokens) {
    for (const key of Object.keys(DEFAULT_CUSTOMIZER) as Array<keyof CustomizerTokens>) {
      const val = entry.tokens[key];
      if (typeof val === 'number' && Number.isFinite(val)) merged[key] = val;
    }
  }
  return merged;
}

export function findMatchingPreset(
  tokens: Record<string, number>,
  presets: Record<string, Record<string, number | undefined>> = THEME_PRESETS,
  defaults: Record<string, number> = DEFAULT_CUSTOMIZER
): string | undefined {
  const keys = Object.keys(defaults);
  return Object.entries(presets).find(([, p]) =>
    keys.every((k) => Math.abs((tokens[k] ?? defaults[k] ?? 0) - (p[k] ?? defaults[k] ?? 0)) < 1e-6)
  )?.[0];
}

export const hasUrlTokenOverrides = (search: string): boolean => {
  const params = new URLSearchParams(search);
  return CUSTOMIZER_URL_PARAMS.some((k) => {
    const raw = params.get(k);
    return raw !== null && raw !== '' && Number.isFinite(Number(raw));
  });
};
