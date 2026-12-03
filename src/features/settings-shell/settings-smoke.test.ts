import { h, render } from 'preact';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, findMiniNodeById } from '../../../tests/unit/preact-dom-shim.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

vi.mock('../../shared/media.js', () => ({
  playTapSound: vi.fn(),
  vibrate: vi.fn(),
  applyVibrationCapability: vi.fn(),
  isVibrationSupported: vi.fn(() => true),
  showSoundHint: vi.fn(),
  isSoundSystemFailed: vi.fn(() => false)
}));

const collectText = (n: { nodeType: number; data: string; childNodes: unknown[] } | null): string => {
  if (!n) return '';
  if (n.nodeType === 3) return n.data;
  return (n.childNodes as Array<{ nodeType: number; data: string; childNodes: unknown[] }>).map(collectText).join('');
};

describe('settings-shell Preact UI, modes, keyboard, and Valibot backup', () => {
  let modes: typeof import('./shell-modes.js');
  let backup: typeof import('./backup-routing.js');
  let nav: typeof import('./router-nav.js');
  let dispatch: typeof import('../../app/command-bus.js').dispatch;
  let state: typeof import('../../shared/store.js').state;
  let storageMock: typeof import('../../shared/storage.js');
  let handleTablistKeyboard: (e: { key: string; preventDefault: () => void }) => boolean;
  const winListeners: Record<string, Array<(e: unknown) => void>> = {};
  const docStyles: Record<string, string> = {};

  beforeAll(async () => {
    vi.stubGlobal('window', {
      addEventListener: vi.fn((evt: string, cb: (e: unknown) => void) => {
        winListeners[evt] = winListeners[evt] || [];
        winListeners[evt]?.push(cb);
      }),
      dispatchEvent: vi.fn((evt: { type: string }) => {
        for (const cb of winListeners[evt.type] || []) cb(evt);
        return true;
      }),
      location: { pathname: '/', search: '', hash: '' }
    });
    vi.stubGlobal('history', { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn() });
    const miniDoc = createMiniDocument() as unknown as Record<string, unknown>;
    miniDoc.documentElement = {
      lang: 'id',
      style: {
        setProperty: (k: string, v: string) => {
          docStyles[k] = v;
        }
      }
    };
    miniDoc.querySelectorAll = () => [];
    miniDoc.activeElement = null;
    vi.stubGlobal('document', miniDoc);

    storageMock = await import('../../shared/storage.js');
    ({ state } = await import('../../shared/store.js'));
    ({ dispatch } = await import('../../app/command-bus.js'));
    const { initFeature } = await import('./settings-shell.feature.js');
    initFeature();
    modes = await import('./shell-modes.js');
    backup = await import('./backup-routing.js');
    nav = await import('./router-nav.js');
    ({ handleTablistKeyboard } = await import('../../app/keyboard-shortcuts.js'));
  });

  beforeEach(() => {
    vi.clearAllMocks();
    state.language = 'id';
    state.appMode = 'tasbih';
    state.dashboardMode = 'counting';
    state.arabicFontSize = 2.5;
    document.documentElement.lang = 'id';
  });

  it('switches dashboard modes and navigates tablist via ArrowRight, ArrowLeft, End, Home', () => {
    modes.switchDashboardMode('stopwatch');
    expect(state.dashboardMode).toBe('stopwatch');
    modes.switchDashboardMode('timer');
    expect(state.dashboardMode).toBe('timer');

    const makeTab = (id: string, mode: string) => {
      const tab = {
        id,
        focus: vi.fn(),
        getAttribute: (k: string) => (k === 'data-mode' ? mode : null),
        closest: (sel: string) =>
          sel.includes('[role="tab"]') ? tab : sel.includes('#dashboard-mode-switcher') ? switcher : null
      };
      return tab;
    };
    const t0 = makeTab('tab-counting', 'counting');
    const t1 = makeTab('tab-stopwatch', 'stopwatch');
    const t2 = makeTab('tab-timer', 'timer');
    const switcher = { querySelectorAll: () => [t0, t1, t2] };
    const origGetById = document.getElementById;
    (document as unknown as { getElementById: (id: string) => unknown }).getElementById = (id: string) =>
      id === 'dashboard-mode-switcher' ? switcher : origGetById(id);

    (document as unknown as { activeElement: unknown }).activeElement = t0;
    expect(handleTablistKeyboard({ key: 'ArrowRight', preventDefault: vi.fn() })).toBe(true);
    expect(t1.focus).toHaveBeenCalled();
    expect(handleTablistKeyboard({ key: 'ArrowLeft', preventDefault: vi.fn() })).toBe(true);
    expect(t2.focus).toHaveBeenCalled();
    (document as unknown as { activeElement: unknown }).activeElement = t1;
    expect(handleTablistKeyboard({ key: 'End', preventDefault: vi.fn() })).toBe(true);
    expect(t2.focus).toHaveBeenCalledTimes(2);
    expect(handleTablistKeyboard({ key: 'Home', preventDefault: vi.fn() })).toBe(true);
    expect(t0.focus).toHaveBeenCalled();
    (document as unknown as { getElementById: typeof origGetById }).getElementById = origGetById;
  });

  it('renders SettingsMenuView reactively across language, appMode, and Arabic slider size', async () => {
    const { SettingsMenuView } = await import('./settings-menu.ui.js');
    const host = createMiniDomNode(1, 'div');
    render(h(SettingsMenuView, null), host as unknown as Element);

    expect(collectText(findMiniNodeById(host, 'menu-page-title'))).toBe('Pilih Dzikir');
    state.appMode = 'habit';
    await dispatch('settings:set-language', { arg: 'en', value: '' });
    await dispatch('settings:set-arabic-size', { value: '3.0' });
    await new Promise((r) => setTimeout(r, 0));

    expect(state.language).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(storageMock.savePersistedState).toHaveBeenCalled();
    expect(collectText(findMiniNodeById(host, 'menu-page-title'))).toBe('Settings');
    expect(findMiniNodeById(host, 'lang-btn-en')?.attrs['aria-pressed']).toBe('true');
    expect(docStyles['--arabic-font-base']).toBe('3rem');
    expect(collectText(findMiniNodeById(host, 'arabic-size-label'))).toBe('3.0rem');
    expect(findMiniNodeById(host, 'slider-arabic-size')?.style['--slider-pct']).toBe('50.0%');

    render(null, host as unknown as Element);
  });

  it('renders SettingsModalView & SettingsAboutView and resolves modal confirm vs cancel callbacks', async () => {
    const { SettingsModalView } = await import('./settings-modal.ui.js');
    const { SettingsAboutView } = await import('./settings-about.ui.js');
    const modalHost = createMiniDomNode(1, 'div');
    const aboutHost = createMiniDomNode(1, 'div');
    render(h(SettingsModalView, null), modalHost as unknown as Element);
    render(h(SettingsAboutView, null), aboutHost as unknown as Element);

    const onYes = vi.fn();
    const onNo = vi.fn();
    nav.showModal('Test Title', 'Test Body', onYes, false, onNo);
    await new Promise((r) => setTimeout(r, 0));
    expect(collectText(findMiniNodeById(modalHost, 'modal-title'))).toBe('Test Title');
    nav.confirmActiveModal();
    expect(onYes).toHaveBeenCalledTimes(1);
    expect(onNo).not.toHaveBeenCalled();

    expect(findMiniNodeById(aboutHost, 'about-licenses-container')).not.toBeNull();
    expect(collectText(findMiniNodeById(aboutHost, 'about-app-version'))).toContain('TasbihKu v');

    render(null, modalHost as unknown as Element);
    render(null, aboutHost as unknown as Element);
  });

  it('validates backup JSON via Valibot parseBackupJson and rejects malformed or invalid payloads', async () => {
    const valid = await backup.parseBackupJson(JSON.stringify({ freeCount: 33, oledMode: true, unknownFuture: 1 }));
    expect(valid.ok).toBe(true);
    if (valid.ok) expect(valid.data.freeCount).toBe(33);

    const missingCount = await backup.parseBackupJson(JSON.stringify({ oledMode: true }));
    expect(missingCount).toEqual({ ok: false, reason: 'invalid-schema' });

    const badType = await backup.parseBackupJson(JSON.stringify({ freeCount: 'not-a-number' }));
    expect(badType).toEqual({ ok: false, reason: 'invalid-schema' });

    const brokenJson = await backup.parseBackupJson('{broken');
    expect(brokenJson).toEqual({ ok: false, reason: 'parse-error' });
  });

  it('re-hydrates themeProfile changes via store subscription and clears overrides when undefined', async () => {
    const removed: string[] = [];
    const style = document.documentElement.style as unknown as { removeProperty?: (k: string) => void };
    (document.documentElement as unknown as { dataset?: Record<string, string> }).dataset = {};
    style.removeProperty = (k: string) => {
      delete docStyles[k];
      removed.push(k);
    };
    state.themeProfile = { preset: 'ocean', tokens: { seedHue: 205 } };
    await new Promise((r) => setTimeout(r, 20));
    expect(docStyles['--seed-hue']).toBe('205');
    state.themeProfile = undefined;
    await new Promise((r) => setTimeout(r, 20));
    expect(removed).toContain('--seed-hue');
  });
});
