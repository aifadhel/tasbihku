import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const showToastMock = vi.fn();
const showModalMock = vi.fn();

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

function setupEnv(opts: { readyState?: string; standalone?: boolean; userAgent?: string } = {}) {
  const { readyState = 'loading', standalone = false, userAgent = 'Mozilla/5.0 Chrome/126.0' } = opts;
  const winListeners: Record<string, Array<(e?: unknown) => void>> = {};
  const els: Record<string, { id: string; style: { display: string } }> = {
    'install-prompt': { id: 'install-prompt', style: { display: 'none' } },
    'btn-install': { id: 'btn-install', style: { display: 'inline-flex' } },
    'install-app-row': { id: 'install-app-row', style: { display: 'flex' } }
  };
  const registerMock = vi.fn(async () => ({ addEventListener: vi.fn() }));
  vi.stubGlobal(
    'CustomEvent',
    class {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    }
  );
  vi.stubGlobal('window', {
    addEventListener: vi.fn((evt: string, cb: (e?: unknown) => void) => {
      winListeners[evt] = winListeners[evt] || [];
      winListeners[evt]?.push(cb);
    }),
    dispatchEvent: vi.fn((evt: { type: string }) => {
      for (const cb of winListeners[evt.type] || []) cb(evt);
      return true;
    }),
    matchMedia: vi.fn(() => ({ matches: standalone }))
  });
  vi.stubGlobal('document', { readyState, getElementById: (id: string) => els[id] || null });
  vi.stubGlobal('navigator', {
    userAgent,
    maxTouchPoints: 0,
    serviceWorker: { register: registerMock, controller: null }
  });
  return { els, winListeners, registerMock };
}

describe('settings-shell app-installer & early PWA boot capture', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('registers SW immediately when document.readyState is complete and on load when loading', async () => {
    const envComplete = setupEnv({ readyState: 'complete' });
    (await import('../../shared/system.js')).initServiceWorker();
    expect(envComplete.registerMock).toHaveBeenCalledWith('./sw.js', { updateViaCache: 'none' });

    vi.resetModules();
    const envLoading = setupEnv({ readyState: 'loading' });
    (await import('../../shared/system.js')).initServiceWorker();
    expect(envLoading.registerMock).not.toHaveBeenCalled();
    for (const cb of envLoading.winListeners.load || []) cb();
    expect(envLoading.registerMock).toHaveBeenCalledWith('./sw.js', { updateViaCache: 'none' });
  });

  it('captures beforeinstallprompt before initInstallPrompt and surfaces install banner', async () => {
    const { els, winListeners } = setupEnv();
    const sys = await import('../../shared/system.js');
    const { installState } = await import('./settings-shell.store.js');
    const installer = await import('./app-installer.js');
    sys.captureInstallPrompt();

    const promptEvt = {
      preventDefault: vi.fn(),
      prompt: vi.fn(async () => {}),
      userChoice: Promise.resolve({ outcome: 'accepted' })
    };
    for (const cb of winListeners.beforeinstallprompt || []) cb(promptEvt);
    expect(promptEvt.preventDefault).toHaveBeenCalledTimes(1);
    expect(sys.getDeferredInstallPrompt()).toBe(promptEvt);

    installer.syncInstallUI();
    expect(installState.value.bannerVisible).toBe(true);
    sys.initInstallPrompt();
    expect(els['install-prompt']?.style.display).toBe('block');

    for (const cb of winListeners.appinstalled || []) cb();
    installer.syncInstallUI();
    expect(sys.getDeferredInstallPrompt()).toBeNull();
    expect(installState.value.bannerVisible).toBe(false);
  });

  it('triggers native prompt when deferredPrompt is ready and handles accept vs dismiss', async () => {
    const { winListeners } = setupEnv();
    const sys = await import('../../shared/system.js');
    const { state } = await import('../../shared/store.js');
    const { installState } = await import('./settings-shell.store.js');
    state.language = 'en';
    const installer = await import('./app-installer.js');
    sys.captureInstallPrompt();

    const makeEvt = (outcome: string) => ({
      preventDefault: vi.fn(),
      prompt: vi.fn(async () => {}),
      userChoice: Promise.resolve({ outcome })
    });

    const acceptedEvt = makeEvt('accepted');
    for (const cb of winListeners.beforeinstallprompt || []) cb(acceptedEvt);
    expect((await installer.promptAppInstall()).status).toBe('accepted');
    expect(acceptedEvt.prompt).toHaveBeenCalledTimes(1);
    expect(sys.getDeferredInstallPrompt()).toBeNull();
    expect(installState.value.bannerVisible).toBe(false);
    expect(showToastMock).toHaveBeenCalledWith('Installing TasbihKu...');

    const dismissedEvt = makeEvt('dismissed');
    for (const cb of winListeners.beforeinstallprompt || []) cb(dismissedEvt);
    expect((await installer.promptAppInstall()).status).toBe('dismissed');
    expect(showToastMock).toHaveBeenLastCalledWith('Installation cancelled. You can install anytime from Settings.');
  });

  it('opens fallback modal with platform instructions when native prompt is unavailable', async () => {
    setupEnv({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/126.0' });
    (await import('../../shared/store.js')).state.language = 'en';
    const browserRes = await (await import('./app-installer.js')).promptAppInstall();
    expect(browserRes).toEqual({ status: 'fallback-modal', platform: 'browser' });
    expect(showModalMock).toHaveBeenCalledWith('Install TasbihKu', expect.stringContaining('Install app'), null, true);

    vi.resetModules();
    setupEnv({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15' });
    (await import('../../shared/store.js')).state.language = 'en';
    const iosRes = await (await import('./app-installer.js')).promptAppInstall();
    expect(iosRes).toEqual({ status: 'fallback-modal', platform: 'ios' });
    expect(showModalMock).toHaveBeenLastCalledWith(
      'Install TasbihKu',
      expect.stringContaining('Add to Home Screen'),
      null,
      true
    );
  });

  it('hides install surfaces when running standalone and supports banner dismiss', async () => {
    setupEnv({ standalone: true });
    (await import('../../shared/store.js')).state.language = 'id';
    const { installState } = await import('./settings-shell.store.js');
    const installer = await import('./app-installer.js');

    installer.syncInstallUI();
    expect(installState.value.rowVisible).toBe(false);
    expect(installState.value.bannerVisible).toBe(false);
    expect((await installer.promptAppInstall()).status).toBe('already-installed');
    expect(showToastMock).toHaveBeenCalledTimes(1);

    installState.value = { ...installState.value, bannerVisible: true };
    installer.dismissInstallPrompt();
    expect(installState.value.bannerVisible).toBe(false);
  });
});
