import * as v from 'valibot';

const nf = (min: number, max: number, step: number, label: string, group: string, fk: string, unit?: string) =>
  v.pipe(
    v.number(),
    v.minValue(min),
    v.maxValue(max),
    v.metadata({
      ui: {
        label,
        labelKey: `customizer_field_${fk}`,
        control: 'slider' as const,
        min,
        max,
        step,
        group,
        groupKey: `customizer_group_${group}`,
        unit,
        bindable: true
      }
    })
  );

export const CustomizerTokensSchema = v.object({
  seedHue: nf(0, 360, 1, 'Accent Hue', 'theme', 'hue', '°'),
  seedChroma: nf(0.02, 0.18, 0.01, 'Accent Chroma', 'theme', 'chroma'),
  radiusBase: nf(6, 24, 1, 'Corner Radius (px)', 'shape', 'radius', 'px'),
  density: nf(0.85, 1.2, 0.05, 'Spacing Density', 'layout', 'density', '×'),
  fontScale: nf(0.85, 1.25, 0.05, 'Arabic Font Scale', 'typography', 'font_scale', '×'),
  motionScale: nf(0, 1.5, 0.1, 'Motion Scale', 'motion', 'motion_scale', '×')
});

export type CustomizerTokens = v.InferOutput<typeof CustomizerTokensSchema>;
export const DEFAULT_CUSTOMIZER: CustomizerTokens = {
  seedHue: 158,
  seedChroma: 0.08,
  radiusBase: 16,
  density: 1,
  fontScale: 1,
  motionScale: 1
};
export const THEME_PRESETS: Record<string, Partial<CustomizerTokens>> = {
  emerald: { ...DEFAULT_CUSTOMIZER },
  gold: { seedHue: 78, seedChroma: 0.09, radiusBase: 16, density: 1, fontScale: 1, motionScale: 1 },
  ocean: { seedHue: 205, seedChroma: 0.09, radiusBase: 14, density: 1, fontScale: 1, motionScale: 1 },
  compact: { seedHue: 158, seedChroma: 0.07, radiusBase: 12, density: 0.9, fontScale: 0.95, motionScale: 0.8 }
};

export const MAX_CUSTOM_CSS_BYTES = 16384;
const CSS_PROPS = ['--seed-hue', '--seed-chroma', '--radius-base', '--density', '--font-scale', '--motion-scale'];
const URL_KEYS =
  'seedHue:hue seedChroma:chroma radiusBase:radius density:density fontScale:fontScale motionScale:motionScale'.split(
    ' '
  );
const CustomizerProfileSchema = v.looseObject({
  version: v.optional(v.number(), 1),
  preset: v.optional(v.string()),
  tokens: v.optional(v.partial(CustomizerTokensSchema)),
  customCss: v.optional(v.string())
});
export type CustomizerProfile = v.InferOutput<typeof CustomizerProfileSchema>;
let overrideSheet: CSSStyleSheet | null = null;

export function validateCustomCss(
  raw: string
): { ok: true; css: string } | { ok: false; reason: 'too-large' | 'unsafe-import' } {
  if (raw.length > MAX_CUSTOM_CSS_BYTES) return { ok: false, reason: 'too-large' };
  if (/@import\b/i.test(raw)) return { ok: false, reason: 'unsafe-import' };
  return { ok: true, css: raw };
}

function parseUrlTokenOverrides(search?: string): Partial<CustomizerTokens> {
  if (!search) return {};
  const q = new URLSearchParams(search);
  const clean: Record<string, number> = {};
  for (const pair of URL_KEYS) {
    const [field, param] = pair.split(':') as [string, string];
    const raw = q.get(param);
    const n = raw === null || raw === '' ? Number.NaN : Number(raw);
    if (Number.isFinite(n)) clean[field] = n;
  }
  const parsed = v.safeParse(v.partial(CustomizerTokensSchema), clean);
  return parsed.success ? parsed.output : {};
}

export function resolveEffectiveTokens(opts: {
  preset?: string;
  user?: Partial<CustomizerTokens>;
  urlSearch?: string;
  safeMode?: boolean;
}): CustomizerTokens {
  if (opts.safeMode) return { ...DEFAULT_CUSTOMIZER };
  const presetObj = opts.preset ? (THEME_PRESETS[opts.preset] ?? {}) : {};
  const userParsed = opts.user ? v.safeParse(v.partial(CustomizerTokensSchema), opts.user) : null;
  const userObj = userParsed?.success ? userParsed.output : {};
  const merged = { ...DEFAULT_CUSTOMIZER, ...presetObj, ...userObj, ...parseUrlTokenOverrides(opts.urlSearch) };
  const verified = v.safeParse(CustomizerTokensSchema, merged);
  return verified.success ? verified.output : { ...DEFAULT_CUSTOMIZER };
}

export function applyOverrideCssSheet(doc: Document | undefined, customCss: string, safeMode = false): void {
  if (!doc || !('adoptedStyleSheets' in doc)) return;
  const target = doc as Document & { adoptedStyleSheets: CSSStyleSheet[] };
  const trimmed = customCss.trim();
  if (safeMode || !trimmed || !validateCustomCss(trimmed).ok || typeof CSSStyleSheet === 'undefined') {
    if (overrideSheet) target.adoptedStyleSheets = target.adoptedStyleSheets.filter((s) => s !== overrideSheet);
    return;
  }
  if (!overrideSheet) overrideSheet = new CSSStyleSheet();
  if (typeof overrideSheet.replaceSync === 'function') overrideSheet.replaceSync(`@layer overrides {\n${trimmed}\n}`);
  if (!target.adoptedStyleSheets.includes(overrideSheet)) {
    target.adoptedStyleSheets = [...target.adoptedStyleSheets, overrideSheet];
  }
}

export function applyCustomizerToDocument(
  tokens: CustomizerTokens,
  customCss = '',
  safeMode = false,
  doc?: Document
): void {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (!targetDoc?.documentElement) return;
  const s = targetDoc.documentElement.style;
  if (safeMode) {
    for (const p of CSS_PROPS) s.removeProperty(p);
    applyOverrideCssSheet(targetDoc, '', true);
    return;
  }
  s.setProperty('--seed-hue', String(tokens.seedHue));
  s.setProperty('--seed-chroma', String(tokens.seedChroma));
  s.setProperty('--radius-base', `${tokens.radiusBase}px`);
  s.setProperty('--density', String(tokens.density));
  s.setProperty('--font-scale', String(tokens.fontScale));
  s.setProperty('--motion-scale', String(tokens.motionScale));
  applyOverrideCssSheet(targetDoc, customCss, false);
}

export function parseCustomizerProfileJson(rawText: string): { ok: true; data: CustomizerProfile } | { ok: false } {
  try {
    const parsed = v.safeParse(CustomizerProfileSchema, JSON.parse(rawText));
    if (!parsed.success) return { ok: false };
    if (parsed.output.customCss && !validateCustomCss(parsed.output.customCss).ok) return { ok: false };
    return { ok: true, data: parsed.output };
  } catch {
    return { ok: false };
  }
}
