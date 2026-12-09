import { h, render } from 'preact';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

const readQuarantinedMock = vi.fn<[], Promise<unknown>>(async () => null);
const dispatchModalMock = vi.fn();

vi.mock('../../src/shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  readQuarantinedState: readQuarantinedMock,
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  readBootPrefs: vi.fn(() => null),
  writeBootPrefs: vi.fn(() => true),
  getRoutineCollapsed: vi.fn(() => false),
  setRoutineCollapsed: vi.fn()
}));

import { registerCommand } from '../../src/app/command-bus.js';
import { type HabitsUiPrefs, HabitsUiSchema } from '../../src/features/habits-ui/habits-ui.schema.js';
import {
  type SettingsShellPrefs,
  SettingsShellSchema
} from '../../src/features/settings-shell/settings-shell.schema.js';
import {
  type TasbihCounterPrefs,
  TasbihCounterSchema
} from '../../src/features/tasbih-counter/tasbih-counter.schema.js';
import { extractSchemaFields, SchemaForm } from '../../src/shared/schema-form.js';
import { DEFAULT_STATE } from '../../src/shared/state-defaults.js';
import { createMiniDocument, createMiniDomNode, findMiniNodeById, type MiniDomNode } from './preact-dom-shim.js';

function collectText(node: MiniDomNode): string {
  if (node.nodeType === 3) return node.data;
  return node.childNodes.map(collectText).join(' ');
}

describe('Step 9 Valibot uiMeta schemas, <SchemaForm>, and ?safe=1 recovery', () => {
  it('extracts typed uiMeta descriptors from all 3 feature schemas', () => {
    const settingsFields = extractSchemaFields(SettingsShellSchema);
    expect(settingsFields.map((f) => f.key)).toEqual([
      'oledMode',
      'language',
      'arabicFontSize',
      'soundEnabled',
      'vibrationEnabled',
      'vibrationInterval',
      'keepScreenOn'
    ]);
    expect(settingsFields.find((f) => f.key === 'arabicFontSize')?.ui).toMatchObject({
      control: 'slider',
      min: 1.5,
      max: 4.5,
      step: 0.1,
      group: 'appearance'
    });

    const tasbihFields = extractSchemaFields(TasbihCounterSchema);
    expect(tasbihFields.map((f) => f.key)).toEqual(['targetLimit']);

    const habitsFields = extractSchemaFields(HabitsUiSchema);
    expect(habitsFields.map((f) => f.key)).toEqual([
      'istiqamahGrace',
      'pagiReminderEnabled',
      'pagiReminderTime',
      'petangReminderEnabled',
      'petangReminderTime'
    ]);
  });

  it('validates bounds including DEFAULT_STATE.vibrationInterval=0 via Valibot safeParse', () => {
    const validTasbih: TasbihCounterPrefs = { targetLimit: 33 };
    const validSettings: SettingsShellPrefs = {
      oledMode: true,
      language: 'en',
      arabicFontSize: 2.5,
      soundEnabled: true,
      vibrationEnabled: true,
      vibrationInterval: DEFAULT_STATE.vibrationInterval,
      keepScreenOn: false
    };
    const validHabits: HabitsUiPrefs = {
      istiqamahGrace: true,
      pagiReminderEnabled: false,
      pagiReminderTime: '06:00',
      petangReminderEnabled: false,
      petangReminderTime: '17:00'
    };
    expect(v.safeParse(TasbihCounterSchema, validTasbih).success).toBe(true);
    expect(v.safeParse(TasbihCounterSchema, { targetLimit: -5 }).success).toBe(false);
    expect(v.safeParse(SettingsShellSchema, validSettings).success).toBe(true);
    expect(v.safeParse(HabitsUiSchema, validHabits).success).toBe(true);
  });

  it('renders accessible M3 controls in <SchemaForm> and gates onChange with Valibot validation', () => {
    vi.stubGlobal('document', createMiniDocument());
    const host = createMiniDomNode(1, 'DIV');
    const onChange = vi.fn();

    render(
      h(SchemaForm, {
        schema: SettingsShellSchema,
        value: {
          oledMode: false,
          language: 'id',
          arabicFontSize: 2.5,
          soundEnabled: true,
          vibrationEnabled: true,
          vibrationInterval: 0,
          keepScreenOn: false
        },
        onChange,
        idPrefix: 'test-settings'
      }),
      host as unknown as Element
    );

    const renderedText = collectText(host);
    expect(renderedText).toContain('OLED Dark Mode');
    expect(renderedText).toContain('Arabic Font Size');
    expect(renderedText).toContain('Bahasa Indonesia');

    const oledInput = findMiniNodeById(host, 'test-settings-oledMode');
    const sizeSlider = findMiniNodeById(host, 'test-settings-arabicFontSize');
    expect(oledInput).not.toBeNull();
    expect(sizeSlider).not.toBeNull();

    // Valid switch toggle emits parsed object via onChange
    oledInput?.listeners.change?.call(oledInput, { type: 'change', currentTarget: { checked: true } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ oledMode: true, vibrationInterval: 0 }));

    // Invalid out-of-range slider value (> 4.5) is rejected by Valibot safeParse
    sizeSlider?.listeners.input?.call(sizeSlider, { type: 'input', currentTarget: { value: '99' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('detects ?safe=1 URL parameter, clears custom theme overrides, and offers quarantine recovery', async () => {
    vi.unstubAllGlobals();
    registerCommand('ui:show-modal', dispatchModalMock);

    const removedProps: string[] = [];
    const removedClasses: string[] = [];
    const mockDoc = {
      documentElement: {
        dataset: {} as Record<string, string>,
        style: {
          removeProperty: (prop: string) => removedProps.push(prop)
        }
      },
      body: {
        classList: {
          remove: (cls: string) => removedClasses.push(cls)
        }
      }
    } as unknown as Document;

    const { isSafeModeUrl, applySafeModeOverrides, offerQuarantineRecovery } = await import('../../src/main.js');
    expect(isSafeModeUrl('?safe=1')).toBe(true);
    expect(isSafeModeUrl('?foo=bar&safe=1')).toBe(true);
    expect(isSafeModeUrl('?safe=0')).toBe(false);
    expect(isSafeModeUrl('')).toBe(false);

    applySafeModeOverrides(mockDoc);
    expect(mockDoc.documentElement.dataset.safeMode).toBe('1');
    expect(removedClasses).toContain('oled-mode');
    expect(removedProps).toContain('--seed-hue');
    expect(removedProps).toContain('--motion-scale');

    readQuarantinedMock.mockResolvedValueOnce({ quarantinedAt: Date.now(), payload: { freeCount: 42 } });
    const offered = await offerQuarantineRecovery(true);
    expect(offered).toBe(true);
    expect(dispatchModalMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Safe Mode Recovery' }));
  });

  it('resolves customizer override cascade (modeDefault < preset < user < URL), ?safe=1 bypass, and bus intercept/alias/undo', async () => {
    const { applyCustomizerToDocument, DEFAULT_CUSTOMIZER, parseCustomizerProfileJson, resolveEffectiveTokens } =
      await import('../../src/shared/customizer.js');
    const tasbihDef = resolveEffectiveTokens({ mode: 'tasbih' });
    const habitDef = resolveEffectiveTokens({ mode: 'habit' });
    expect(tasbihDef.seedHue).toBe(158);
    expect(habitDef.seedHue).toBe(205);
    expect(habitDef.radiusBase).toBe(14);

    const eff = resolveEffectiveTokens({
      preset: 'gold',
      user: { density: 0.9 },
      urlSearch: '?radius=20'
    });
    expect(eff.seedHue).toBe(78);
    expect(eff.density).toBe(0.9);
    expect(eff.radiusBase).toBe(20);

    const safeEff = resolveEffectiveTokens({
      preset: 'gold',
      user: { density: 0.9 },
      urlSearch: '?radius=20',
      safeMode: true
    });
    expect(safeEff).toEqual(DEFAULT_CUSTOMIZER);

    const parsed = parseCustomizerProfileJson(
      JSON.stringify({ preset: 'ocean', tokens: { density: 1.1 }, extraKey: 1 })
    );
    expect(parsed.ok).toBe(true);
    expect(parseCustomizerProfileJson('{bad').ok).toBe(false);

    const sheetInstances: Array<{ replaceSync: ReturnType<typeof vi.fn> }> = [];
    vi.stubGlobal(
      'CSSStyleSheet',
      class {
        replaceSync = vi.fn();
        constructor() {
          sheetInstances.push(this);
        }
      }
    );
    const props = new Map<string, string>();
    const mockDoc = {
      documentElement: {
        style: {
          setProperty: (k: string, val: string) => props.set(k, val),
          removeProperty: (k: string) => props.delete(k)
        }
      },
      adoptedStyleSheets: [] as unknown[]
    } as unknown as Document & { adoptedStyleSheets: unknown[] };
    applyCustomizerToDocument(eff, '.card { opacity: 0.95; }', false, mockDoc);
    expect(props.get('--radius-base')).toBe('20px');
    expect(sheetInstances[0]?.replaceSync).toHaveBeenCalledWith(expect.stringContaining('@layer overrides'));
    expect(mockDoc.adoptedStyleSheets).toHaveLength(1);

    applyCustomizerToDocument(eff, '.card { opacity: 0.95; }', true, mockDoc);
    expect(mockDoc.adoptedStyleSheets).toHaveLength(0);
    expect(props.has('--radius-base')).toBe(false);

    const { clearUndoHistory, dispatch, registerCommandAlias, undoLastCommand, useCommandMiddleware } = await import(
      '../../src/app/command-bus.js'
    );
    clearUndoHistory();
    let count = 0;
    registerCommand('test:inc', () => ++count, {
      undo: () => {
        count -= 1;
      }
    });
    const unAlias = registerCommandAlias('test:inc-legacy', 'test:inc');
    const unMw = useCommandMiddleware({ intercept: (_id, p) => p !== 'block' });
    await dispatch('test:inc-legacy');
    expect(count).toBe(1);
    await dispatch('test:inc', 'block');
    expect(count).toBe(1);
    expect(await undoLastCommand()).toBe(true);
    expect(count).toBe(0);
    unAlias();
    unMw();
    vi.unstubAllGlobals();
  });

  it('supports bilingual SchemaForm sliders, CSS safety validation, preset matching, and SettingsCustomizerBody flows', async () => {
    const miniDoc = createMiniDocument();
    const props = new Map<string, string>();
    const docProxy = miniDoc as unknown as Document & { adoptedStyleSheets: unknown[] };
    Object.defineProperty(miniDoc, 'documentElement', {
      value: {
        dataset: {},
        style: {
          setProperty: (k: string, val: string) => props.set(k, val),
          removeProperty: (k: string) => props.delete(k)
        }
      }
    });
    Object.defineProperty(miniDoc, 'body', { value: createMiniDomNode(1, 'BODY') });
    Object.defineProperty(miniDoc, 'adoptedStyleSheets', { value: [], writable: true });
    vi.stubGlobal('document', docProxy);
    vi.stubGlobal('window', { location: { search: '' } });
    const rafTimers = new Set<ReturnType<typeof setTimeout>>();
    vi.stubGlobal('requestAnimationFrame', (cb: (ts: number) => void) => {
      const id = setTimeout(() => {
        rafTimers.delete(id);
        cb(0);
      }, 0);
      rafTimers.add(id);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) => {
      clearTimeout(id);
      rafTimers.delete(id);
    });
    vi.stubGlobal(
      'CSSStyleSheet',
      class {
        replaceSync = vi.fn();
      }
    );

    const { CustomizerTokensSchema, DEFAULT_CUSTOMIZER, parseCustomizerProfileJson, THEME_PRESETS, validateCustomCss } =
      await import('../../src/shared/customizer.js');
    expect(validateCustomCss('@import url("x.css");')).toEqual({ ok: false, reason: 'unsafe-import' });
    expect(validateCustomCss('a'.repeat(16385))).toEqual({ ok: false, reason: 'too-large' });
    expect(parseCustomizerProfileJson(JSON.stringify({ customCss: '@import "x.css";' })).ok).toBe(false);

    const { findMatchingPreset, getModeThemeProfile, setModeThemeProfile } = await import(
      '../../src/shared/customizer-presets.js'
    );
    expect(
      findMatchingPreset({ ...DEFAULT_CUSTOMIZER, seedHue: 78, seedChroma: 0.09 }, THEME_PRESETS, DEFAULT_CUSTOMIZER)
    ).toBe('gold');
    expect(
      findMatchingPreset({ ...DEFAULT_CUSTOMIZER, seedHue: 292, seedChroma: 0.09 }, THEME_PRESETS, DEFAULT_CUSTOMIZER)
    ).toBe('amethyst');
    expect(
      findMatchingPreset({ ...DEFAULT_CUSTOMIZER, seedHue: 12, seedChroma: 0.09 }, THEME_PRESETS, DEFAULT_CUSTOMIZER)
    ).toBe('rose');
    expect(
      findMatchingPreset({ ...DEFAULT_CUSTOMIZER, seedHue: 220 }, THEME_PRESETS, DEFAULT_CUSTOMIZER)
    ).toBeUndefined();

    const perMode = setModeThemeProfile(
      setModeThemeProfile(undefined, 'tasbih', { preset: 'gold', tokens: { ...THEME_PRESETS.gold } }),
      'habit',
      { preset: 'rose', tokens: { ...THEME_PRESETS.rose } }
    );
    expect(getModeThemeProfile(perMode, 'tasbih')?.preset).toBe('gold');
    expect(getModeThemeProfile(perMode, 'habit')?.preset).toBe('rose');
    const afterResetHabit = setModeThemeProfile(perMode, 'habit', undefined);
    expect(getModeThemeProfile(afterResetHabit, 'habit')).toBeUndefined();
    expect(getModeThemeProfile(afterResetHabit, 'tasbih')?.preset).toBe('gold');
    expect(setModeThemeProfile(afterResetHabit, 'tasbih', undefined)).toBeUndefined();

    const { SettingsCustomizerBody } = await import('../../src/features/settings-shell/settings-customizer.ui.js');
    const { state, stateSignals } = await import('../../src/shared/store.js');
    state.language = 'id';
    state.appMode = 'tasbih';
    state.themeProfile = undefined;

    const host = createMiniDomNode(1, 'DIV');
    render(h(SettingsCustomizerBody, null), host as unknown as Element);
    const initialText = collectText(host);
    expect(initialText).toContain('Warna Tema');
    expect(initialText).toContain('Rona Aksen');
    expect(initialText).toContain('158°');

    const hueSlider = findMiniNodeById(host, 'theme-customizer-seedHue');
    expect(hueSlider?.attrs.class).toBe('m3-slider');
    expect(hueSlider?.attrs['aria-valuetext']).toBe('158°');
    expect(hueSlider?.style['--slider-pct']).toBe('43.9%');
    hueSlider?.listeners.input?.call(hueSlider, { type: 'input', currentTarget: { value: '220' } });
    await new Promise((r) => setTimeout(r, 0));
    expect(props.get('--seed-hue')).toBe('220');
    expect(stateSignals.themeProfile.value?.modes?.tasbih?.preset).toBeUndefined();
    expect(collectText(host)).toContain('Kustom');

    // Switch Customizer target tab to Habit -> previews Habit Ocean default (205°)
    const habitTab = findMiniNodeById(host, 'customizer-mode-habit');
    habitTab?.listeners.click?.call(habitTab, { type: 'click' });
    await new Promise((r) => setTimeout(r, 0));
    expect((miniDoc.documentElement as unknown as { dataset: Record<string, string> }).dataset.appMode).toBe('habit');
    expect(collectText(host)).toContain('205°');
    expect(collectText(host)).toContain('Sedang mempratinjau tema Habit');

    // Switch back to Tasbih and test invalid CSS validation + Reset Tasbih
    const tasbihTab = findMiniNodeById(host, 'customizer-mode-tasbih');
    tasbihTab?.listeners.click?.call(tasbihTab, { type: 'click' });
    await new Promise((r) => setTimeout(r, 0));
    expect(props.get('--seed-hue')).toBe('220');

    const walkNodes = (n: MiniDomNode): MiniDomNode[] => [n, ...n.childNodes.flatMap(walkNodes)];
    const cssInput = findMiniNodeById(host, 'customizer-user-css');
    cssInput?.listeners.input?.call(cssInput, { type: 'input', currentTarget: { value: '@import "bad.css";' } });
    await new Promise((r) => setTimeout(r, 0));
    const applyBtn = host.childNodes
      .flatMap(walkNodes)
      .find((n) => n.tagName === 'BUTTON' && collectText(n).includes('Terapkan CSS'));
    applyBtn?.listeners.click?.call(applyBtn, { type: 'click' });
    await new Promise((r) => setTimeout(r, 0));
    expect(collectText(host)).toContain('@import');
    expect(stateSignals.themeProfile.value?.modes?.tasbih?.customCss).toBeUndefined();

    // Copy Tasbih theme (hue 220) to Habit mode
    const copyBtn = host.childNodes
      .flatMap(walkNodes)
      .find((n) => n.tagName === 'BUTTON' && collectText(n).includes('Salin ke Habit'));
    copyBtn?.listeners.click?.call(copyBtn, { type: 'click' });
    await new Promise((r) => setTimeout(r, 0));
    expect(stateSignals.themeProfile.value?.modes?.habit?.tokens?.seedHue).toBe(220);

    // Reset Tasbih only -> Habit keeps its copied theme
    const resetBtn = host.childNodes
      .flatMap(walkNodes)
      .find((n) => n.tagName === 'BUTTON' && collectText(n).includes('Reset Tasbih'));
    resetBtn?.listeners.click?.call(resetBtn, { type: 'click' });
    await new Promise((r) => setTimeout(r, 0));
    expect(stateSignals.themeProfile.value?.modes?.tasbih).toBeUndefined();
    expect(stateSignals.themeProfile.value?.modes?.habit?.tokens?.seedHue).toBe(220);
    expect(props.has('--seed-hue')).toBe(false);

    const formHost = createMiniDomNode(1, 'DIV');
    render(
      h(SchemaForm, {
        schema: CustomizerTokensSchema,
        value: DEFAULT_CUSTOMIZER,
        onChange: vi.fn(),
        translate: (k) => `T:${k}`
      }),
      formHost as unknown as Element
    );
    expect(collectText(formHost)).toContain('T:customizer_group_theme');

    render(null, host as unknown as Element);
    render(null, formHost as unknown as Element);
    await new Promise((r) => setTimeout(r, 0));
    for (const id of rafTimers) clearTimeout(id);
    vi.unstubAllGlobals();
  });
});
