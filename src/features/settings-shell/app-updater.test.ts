import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const showToastMock = vi.fn();
const showModalMock = vi.fn();
const setManualUpdateCheckMock = vi.fn();

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));
vi.mock('../../shared/toast.js', () => ({ showToast: showToastMock }));
vi.mock('./router-nav.js', () => ({
  showModal: showModalMock,
  closeModal: vi.fn(),
  goBack: vi.fn(),
  initRouterListeners: vi.fn(),
  showPage: vi.fn()
}));
vi.mock('../../shared/system.js', () => ({
  requestWakeLock: vi.fn(),
  releaseWakeLock: vi.fn(),
  toggleWakeLock: vi.fn(),
  setManualUpdateCheck: setManualUpdateCheckMock
}));

interface TestReg {
  installing: unknown;
  waiting: unknown;
  active?: unknown;
  update: () => Promise<unknown>;
}

function mockSw(reg: unknown, onLine = true, controller: unknown = {}): void {
  vi.stubGlobal('navigator', {
    onLine,
    serviceWorker: {
      controller,
      getRegistration: vi.fn(async () => reg),
      register: vi.fn(async () => reg),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }
  });
}

describe('settings-shell app-updater', () => {
  let updater: typeof import('./app-updater.js');
  let storeMod: typeof import('./settings-shell.store.js');
  let state: typeof import('../../shared/store.js').state;
  let APP_VERSION: string;

  beforeAll(async () => {
    vi.stubGlobal('document', { documentElement: { lang: 'id' }, getElementById: () => null });
    ({ APP_VERSION } = await import('../../app/version.js'));
    ({ state } = await import('../../shared/store.js'));
    storeMod = await import('./settings-shell.store.js');
    updater = await import('./app-updater.js');
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    state.language = 'id';
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('caches', { keys: vi.fn(async () => [`tasbihku-v${APP_VERSION}`]) });
    updater.resetUpdaterState();
    storeMod.resetSettingsStore();
  });

  it('compares semantic version strings and syncs footer labels across languages', () => {
    expect(updater.compareVersions('1.16.2', '1.16.1')).toBe(1);
    expect(updater.compareVersions('2.0.0', '1.99.9')).toBe(1);
    expect(updater.compareVersions('1.16.1', '1.16.1')).toBe(0);
    expect(updater.compareVersions('1.2.0', '1.10.0')).toBe(-1);
    expect(updater.compareVersions('tasbihku-v1.17.0', '1.16.9')).toBe(1);
    expect(updater.compareVersions('invalid', '1.16.1')).toBe(0);
    updater.syncVersionUI();
    expect(storeMod.updaterState.value.versionText).toBe(`tasbihku-v${APP_VERSION}`);
    expect(storeMod.updaterState.value.ariaLabel).toContain(APP_VERSION);
    expect(storeMod.updaterState.value.statusText).toBe('Ketuk untuk periksa pembaruan');
    state.language = 'en';
    updater.syncVersionUI();
    expect(storeMod.updaterState.value.statusText).toBe('Tap to check for updates');
  });

  it('reports unsupported and offline statuses cleanly', async () => {
    expect((await updater.checkForAppUpdate()).status).toBe('unsupported');
    expect(storeMod.updaterState.value.checking).toBe(false);
    expect(storeMod.updaterState.value.tone).toBe('error');

    const updateSpy = vi.fn();
    mockSw({ update: updateSpy }, false);
    expect((await updater.checkForAppUpdate()).status).toBe('offline');
    expect(updateSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledTimes(2);
  });

  it('shows up-to-date feedback when no newer worker or cache is found', async () => {
    const reg: TestReg = { installing: null, waiting: null, active: { state: 'activated' }, update: vi.fn() };
    reg.update = vi.fn(async () => reg);
    mockSw(reg);
    expect((await updater.checkForAppUpdate()).status).toBe('up-to-date');
    expect(reg.update).toHaveBeenCalledTimes(1);
    expect(setManualUpdateCheckMock).toHaveBeenNthCalledWith(1, true);
    expect(setManualUpdateCheckMock).toHaveBeenLastCalledWith(false);
    expect(showToastMock).toHaveBeenCalledWith(expect.stringContaining(APP_VERSION));
  });

  it('prompts to reload when a new worker installs and supports cancel then retry', async () => {
    const listeners: Record<string, () => void> = {};
    const newWorker = {
      state: 'installing',
      postMessage: vi.fn(),
      addEventListener: vi.fn((evt: string, cb: () => void) => {
        listeners[evt] = cb;
      }),
      removeEventListener: vi.fn()
    };
    const reg: TestReg = { installing: null, waiting: null, update: vi.fn() };
    reg.update = vi.fn(async () => {
      reg.installing = newWorker;
      setTimeout(() => {
        newWorker.state = 'installed';
        reg.waiting = newWorker;
        reg.installing = null;
        listeners.statechange?.();
      }, 0);
      return reg;
    });
    mockSw(reg);
    vi.stubGlobal('caches', {
      keys: vi
        .fn()
        .mockResolvedValueOnce([`tasbihku-v${APP_VERSION}`])
        .mockResolvedValue(['tasbihku-v9.9.9'])
    });
    const reloadSpy = vi.fn();
    const res = await updater.checkForAppUpdate({ reloadFn: reloadSpy });
    expect(res).toEqual({ status: 'update-available', version: '9.9.9' });
    expect(storeMod.updaterState.value.hasUpdate).toBe(true);
    const [, msg, , isAlert, onNo] = showModalMock.mock.calls[0] as [string, string, () => void, boolean, () => void];
    expect(msg).toContain('9.9.9');
    expect(isAlert).toBe(false);
    onNo?.();
    expect(reloadSpy).not.toHaveBeenCalled();

    expect((await updater.checkForAppUpdate({ reloadFn: reloadSpy })).status).toBe('update-available');
    expect(reg.update).toHaveBeenCalledTimes(1);
    const yesAction = (showModalMock.mock.calls[1] as [string, string, () => Promise<void>])[2];
    await yesAction();
    expect(newWorker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('detects cached update, handles error/concurrency, and ignores initial no-controller activation', async () => {
    const reg1: TestReg = { installing: null, waiting: null, update: vi.fn(async () => reg1) };
    mockSw(reg1);
    vi.stubGlobal('caches', { keys: vi.fn(async () => [`tasbihku-v${APP_VERSION}`, 'tasbihku-v9.9.9']) });
    const cachedRes = await updater.checkForAppUpdate({ reloadFn: vi.fn() });
    expect(cachedRes).toEqual({ status: 'update-available', version: '9.9.9' });

    updater.resetUpdaterState();
    vi.stubGlobal('caches', { keys: vi.fn(async () => [`tasbihku-v${APP_VERSION}`]) });
    let rejectUpdate: ((e: Error) => void) | undefined;
    const pendingUpdateFn = vi.fn(
      () =>
        new Promise((_, rej) => {
          rejectUpdate = rej;
        })
    );
    mockSw({ installing: null, waiting: null, update: pendingUpdateFn });
    const first = updater.checkForAppUpdate();
    await new Promise((r) => setTimeout(r, 0));
    expect((await updater.checkForAppUpdate()).status).toBe('busy');
    expect(storeMod.updaterState.value.checking).toBe(true);
    rejectUpdate?.(new Error('network error'));
    expect((await first).status).toBe('error');
    expect(storeMod.updaterState.value.tone).toBe('error');

    const firstWorker = { state: 'activated', addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const reg3: TestReg = { installing: firstWorker, waiting: null, active: null, update: vi.fn() };
    reg3.update = vi.fn(async () => {
      reg3.active = firstWorker;
      reg3.installing = null;
      return reg3;
    });
    mockSw(reg3, true, null);
    expect((await updater.checkForAppUpdate()).status).toBe('up-to-date');
  });
});
