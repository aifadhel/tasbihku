import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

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

describe('router-nav & modal stack navigation', () => {
  let slots: typeof import('../../app/slots.js');
  let nav: typeof import('./router-nav.js');
  let popstateHandler: ((e: { state?: { pageId?: string } }) => void) | undefined;

  beforeAll(async () => {
    vi.stubGlobal('window', {
      addEventListener: vi.fn((evt: string, cb: (e: { state?: { pageId?: string } }) => void) => {
        if (evt === 'popstate') popstateHandler = cb;
      }),
      location: { pathname: '/', href: 'http://localhost/' }
    });
    vi.stubGlobal('history', { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn() });
    vi.stubGlobal('document', {
      querySelector: vi.fn(() => null),
      querySelectorAll: vi.fn(() => []),
      getElementById: vi.fn(() => null)
    });
    slots = await import('../../app/slots.js');
    nav = await import('./router-nav.js');
  });

  beforeEach(() => {
    slots.resetModalStack();
    slots.resetInternalHistoryStack();
    vi.clearAllMocks();
  });

  it('pushes modal to activeModalStack once (idempotent) and pushes history', () => {
    const closeFn = vi.fn();
    slots.registerModalOpen('test-modal', closeFn);
    slots.registerModalOpen('test-modal', closeFn);
    expect(slots.hasActiveModals()).toBe(true);
    expect(slots.activeModalStack).toHaveLength(1);
    expect(globalThis.history.pushState).toHaveBeenCalledTimes(1);
  });

  it('calls history.back when closed via UI action, not when closed via popstate', () => {
    const closeFn = vi.fn();
    slots.registerModalOpen('m1', closeFn);
    slots.registerModalClose('m1', false);
    expect(slots.hasActiveModals()).toBe(false);
    expect(globalThis.history.back).toHaveBeenCalledTimes(1);

    slots.registerModalOpen('m2', closeFn);
    slots.registerModalClose('m2', true);
    expect(slots.hasActiveModals()).toBe(false);
    expect(globalThis.history.back).toHaveBeenCalledTimes(1);
  });

  it('intercepts popstate to close topmost modal without changing pages', () => {
    const close1 = vi.fn();
    const close2 = vi.fn();
    const app = { inert: false };
    vi.mocked(document.getElementById).mockReturnValue(app as HTMLElement);
    slots.registerModalOpen('m1', close1);
    slots.registerModalOpen('m2', close2);
    expect(typeof popstateHandler).toBe('function');

    popstateHandler?.({ state: { pageId: 'page-menu' } });
    expect(close2).toHaveBeenCalledWith(true);
    expect(close1).not.toHaveBeenCalled();
    expect(slots.activeModalStack).toHaveLength(1);
    expect(slots.activeModalStack[0]?.id).toBe('m1');
    expect(app.inert).toBe(true);

    popstateHandler?.({ state: { pageId: 'page-menu' } });
    expect(close1).toHaveBeenCalledWith(true);
    expect(app.inert).toBe(false);
    vi.mocked(document.getElementById).mockReturnValue(null);
  });

  it('goBack dismisses top modal without history.back and uses history.back when stack non-empty', () => {
    const closeFn = vi.fn();
    slots.registerModalOpen('m1', closeFn);
    nav.goBack('page-dashboard');
    expect(closeFn).toHaveBeenCalledWith(false);
    expect(globalThis.history.back).not.toHaveBeenCalled();

    slots.activeModalStack.length = 0;
    slots.getInternalHistoryStack().push('page-menu');
    nav.goBack('page-dashboard');
    expect(globalThis.history.back).toHaveBeenCalledTimes(1);
  });

  it('showPage is idempotent when target page is already active', () => {
    const active = { id: 'page-dashboard', classList: { contains: () => true, add: vi.fn(), remove: vi.fn() } };
    globalThis.document.querySelector = vi.fn((sel: string) =>
      sel === '.page.active' ? (active as unknown as Element) : null
    );
    nav.showPage('page-dashboard');
    expect(globalThis.history.pushState).not.toHaveBeenCalled();
    globalThis.document.querySelector = vi.fn(() => null);
  });

  it('replaces history entry in-place via swapModal during modal-to-modal transition without history.back', () => {
    const close1 = vi.fn();
    const close2 = vi.fn();
    slots.registerModalOpen('modal-detail', close1);
    slots.swapModal('modal-detail');
    slots.registerModalOpen('modal-edit', close2);
    expect(globalThis.history.back).not.toHaveBeenCalled();
    expect(globalThis.history.replaceState).toHaveBeenCalledWith({ modal: 'modal-edit' }, '', expect.any(String));
    expect(slots.activeModalStack).toHaveLength(1);
    expect(slots.activeModalStack[0]?.id).toBe('modal-edit');
  });

  it('ignores popstate from programmatic modal close without popping pages or closing next modal', () => {
    slots.getInternalHistoryStack().push('page-menu', 'page-editor');
    slots.registerModalOpen('m1', vi.fn());
    slots.registerModalClose('m1', false);
    const close2 = vi.fn();
    slots.registerModalOpen('m2', close2);

    popstateHandler?.({ state: { pageId: 'page-editor' } });
    expect(close2).not.toHaveBeenCalled();
    expect(slots.activeModalStack.map((m) => m.id)).toEqual(['m2']);
    expect(slots.getInternalHistoryStack()).toEqual(['page-menu', 'page-editor']);
  });

  it('confirmActiveModal swaps in-place when onYes chains another modal', () => {
    nav.showModal('Reset', 'Confirm?', () => {
      nav.showModal('Done', 'Restored', null, true);
    });
    nav.confirmActiveModal();

    expect(globalThis.history.back).not.toHaveBeenCalled();
    expect(globalThis.history.replaceState).toHaveBeenCalledWith({ modal: 'modal-overlay' }, '', expect.any(String));
    expect(slots.activeModalStack.map((m) => m.id)).toEqual(['modal-overlay']);
    nav.closeModal(true);
  });

  it('confirmActiveModal with goBack preserves page history and replaces in-place on empty stack', () => {
    nav.showModal('Saved', 'Ok', () => nav.goBack('page-menu'), true);
    nav.confirmActiveModal();
    expect(globalThis.history.back).not.toHaveBeenCalled();
    expect(globalThis.history.replaceState).toHaveBeenCalledWith({ pageId: 'page-menu' }, '', '#page-menu');

    vi.clearAllMocks();
    slots.resetModalStack();
    slots.getInternalHistoryStack().push('page-menu', 'page-editor');
    nav.showModal('Saved', 'Ok', () => nav.goBack('page-menu'), true);
    nav.confirmActiveModal();
    expect(globalThis.history.back).toHaveBeenCalledTimes(2);
    popstateHandler?.({ state: { pageId: 'page-editor' } });
    expect(slots.getInternalHistoryStack()).toEqual(['page-menu', 'page-editor']);
    popstateHandler?.({ state: { pageId: 'page-menu' } });
    expect(slots.getInternalHistoryStack()).toEqual(['page-menu']);
  });

  it('closeModal swaps in-place when UI cancel callback opens another modal', () => {
    nav.showModal('Archive', 'Sure?', null, false, () => {
      slots.registerModalOpen('habit-modal', vi.fn());
    });
    nav.closeModal(false);

    expect(globalThis.history.back).not.toHaveBeenCalled();
    expect(globalThis.history.replaceState).toHaveBeenCalledWith({ modal: 'habit-modal' }, '', expect.any(String));
    expect(slots.activeModalStack.map((m) => m.id)).toEqual(['habit-modal']);
  });

  it('restores internalHistoryStack when browser Forward navigates to a non-top page', () => {
    slots.getInternalHistoryStack().push('page-menu');
    popstateHandler?.({ state: { pageId: 'page-editor' } });
    expect(slots.getInternalHistoryStack()).toEqual(['page-menu', 'page-editor']);
    popstateHandler?.({ state: {} });
    expect(slots.getInternalHistoryStack()).toEqual([]);
  });
});
