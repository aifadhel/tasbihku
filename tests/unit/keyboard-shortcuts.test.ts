import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const dispatchSpy = vi.fn(async () => {});

vi.mock('../../src/app/command-bus.js', () => ({
  dispatch: dispatchSpy
}));

vi.mock('../../src/shared/media.js', () => ({
  vibrate: vi.fn()
}));

interface MockElement {
  id?: string;
  tagName?: string;
  style?: Record<string, string>;
  classList: { contains: (cls: string) => boolean; remove: ReturnType<typeof vi.fn> };
  closest?: (sel: string) => MockElement | null;
}

describe('keyboard-shortcuts (page-scoped shortcuts & Enter/Space fix)', () => {
  const listeners: Record<string, (e: Record<string, unknown>) => void> = {};
  const listenerOptions: Record<string, AddEventListenerOptions | boolean | undefined> = {};
  const pages: Record<string, MockElement> = {};
  let activeModalStackRef: Array<{ id: string; closeFn: (fromPopstate?: boolean) => void }> = [];

  const makePage = (id: string, active: boolean): MockElement => ({
    id,
    tagName: 'DIV',
    style: { display: 'flex' },
    classList: { contains: (c) => c === 'active' && active, remove: vi.fn() }
  });

  beforeAll(async () => {
    vi.stubGlobal('document', {
      activeElement: null,
      addEventListener: (
        evt: string,
        fn: (e: Record<string, unknown>) => void,
        opts?: AddEventListenerOptions | boolean
      ) => {
        listeners[evt] = fn;
        listenerOptions[evt] = opts;
      },
      getElementById: (id: string) => pages[id] ?? null,
      querySelector: () => null
    });
    const slots = await import('../../src/app/slots.js');
    activeModalStackRef = slots.activeModalStack;
    const { initKeyboardShortcuts } = await import('../../src/app/keyboard-shortcuts.js');
    initKeyboardShortcuts();
  });

  beforeEach(() => {
    dispatchSpy.mockClear();
    activeModalStackRef.length = 0;
    pages['page-dashboard'] = makePage('page-dashboard', false);
    pages['page-player'] = makePage('page-player', false);
    pages['tasbih-dashboard-view'] = makePage('tasbih-dashboard-view', false);
  });

  it('does NOT hijack Enter or Space when on #page-menu (native button activation preserved)', () => {
    const preventDefault = vi.fn();
    const menuBtn = { tagName: 'BUTTON', id: 'menu-item-btn', closest: () => menuBtn };
    listeners.keydown?.({ key: 'Enter', target: menuBtn, preventDefault });
    listeners.keydown?.({ key: ' ', target: menuBtn, preventDefault });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('does NOT hijack Enter/Space on interactive buttons inside active dashboard', () => {
    pages['page-dashboard'] = makePage('page-dashboard', true);
    const preventDefault = vi.fn();
    const resetBtn = { tagName: 'BUTTON', id: 'dashboard-reset-btn', closest: () => resetBtn };
    listeners.keydown?.({ key: 'Enter', target: resetBtn, preventDefault });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('dispatches tasbih:dashboard-main on Space/Enter and tasbih:dashboard-reset on KeyR on active tasbih dashboard', () => {
    pages['page-dashboard'] = makePage('page-dashboard', true);
    const bodyTarget = { tagName: 'BODY', closest: () => null };
    const preventDefault = vi.fn();

    listeners.keydown?.({ key: ' ', target: bodyTarget, preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenLastCalledWith('tasbih:dashboard-main');

    listeners.keydown?.({ key: 'r', code: 'KeyR', target: bodyTarget, preventDefault });
    expect(dispatchSpy).toHaveBeenLastCalledWith('tasbih:dashboard-reset');
  });

  it('dispatches dzikir:player-increment and Ctrl+Z undo on active player page', () => {
    pages['page-player'] = makePage('page-player', true);
    const bodyTarget = { tagName: 'BODY', closest: () => null };
    const preventDefault = vi.fn();

    listeners.keydown?.({ key: 'Enter', target: bodyTarget, preventDefault });
    expect(dispatchSpy).toHaveBeenLastCalledWith('dzikir:player-increment');

    listeners.keydown?.({ key: 'z', ctrlKey: true, target: bodyTarget, preventDefault });
    expect(dispatchSpy).toHaveBeenLastCalledWith('dzikir:player-undo');
  });

  it('closes topmost active modal on Escape without firing page actions', () => {
    const closeFn = vi.fn();
    activeModalStackRef.push({ id: 'habit-modal', closeFn });
    listeners.keydown?.({ key: 'Escape', target: { tagName: 'BODY' }, preventDefault: vi.fn() });

    expect(closeFn).toHaveBeenCalledWith(false);
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('ignores already defaultPrevented keydown events and uses passive touchstart', () => {
    expect(listenerOptions.touchstart).toMatchObject({ passive: true });
    pages['page-dashboard'] = makePage('page-dashboard', true);
    const preventDefault = vi.fn();
    listeners.keydown?.({
      key: ' ',
      defaultPrevented: true,
      target: { tagName: 'BODY', closest: () => null },
      preventDefault
    });
    expect(preventDefault).not.toHaveBeenCalled();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('ignores Space/Enter keydown auto-repeat while allowing rapid discrete presses', () => {
    pages['page-dashboard'] = makePage('page-dashboard', true);
    const bodyTarget = { tagName: 'BODY', closest: () => null };
    const preventDefault = vi.fn();

    listeners.keydown?.({ key: ' ', repeat: false, target: bodyTarget, preventDefault });
    listeners.keydown?.({ key: ' ', repeat: true, target: bodyTarget, preventDefault });
    listeners.keydown?.({ key: ' ', repeat: false, target: bodyTarget, preventDefault });

    expect(preventDefault).toHaveBeenCalledTimes(3);
    expect(dispatchSpy).toHaveBeenCalledTimes(2);
    expect(dispatchSpy).toHaveBeenLastCalledWith('tasbih:dashboard-main');
  });
});
