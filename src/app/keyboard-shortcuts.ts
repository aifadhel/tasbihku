import { vibrate } from '../shared/media.js';
import { dispatch } from './command-bus.js';
import { activeModalStack } from './slots.js';

let touchStartX = 0;
let touchStartY = 0;
let touchEndX = 0;
let touchEndY = 0;
let lastTapTime = 0;
let longPressTimer: ReturnType<typeof setTimeout> | null = null;
let shortcutAbort: AbortController | null = null;
const SWIPE_THRESHOLD = 50;

export function handleTablistKeyboard(e: { key: string; preventDefault: () => void }): boolean {
  if (typeof document === 'undefined') return false;
  const tablist = document.getElementById('dashboard-mode-switcher');
  if (!tablist) return false;
  const activeEl = document.activeElement as Element | null;
  const focusedTab =
    activeEl && typeof activeEl.closest === 'function'
      ? activeEl.closest('#dashboard-mode-switcher [role="tab"]')
      : null;
  if (!focusedTab) return false;

  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]')) as HTMLElement[];
  const currentIndex = tabs.indexOf(focusedTab as HTMLElement);
  if (currentIndex === -1) return false;

  let targetIndex = -1;
  if (e.key === 'ArrowRight') targetIndex = (currentIndex + 1) % tabs.length;
  else if (e.key === 'ArrowLeft') targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
  else if (e.key === 'Home') targetIndex = 0;
  else if (e.key === 'End') targetIndex = tabs.length - 1;

  if (targetIndex !== -1) {
    e.preventDefault();
    const targetTab = tabs[targetIndex];
    const mode = targetTab?.getAttribute('data-mode');
    if (mode && targetTab) {
      dispatch('settings:switch-dashboard-mode', { arg: mode }).catch(console.error);
      targetTab.focus();
    }
    return true;
  }
  return false;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName?.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(el.isContentEditable);
}

function isOtherInteractiveTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const interactive =
    typeof el.closest === 'function' ? el.closest('button, a[href], [role="button"], [role="tab"]') : null;
  if (!interactive) {
    const tag = el.tagName?.toUpperCase();
    return tag === 'BUTTON' || tag === 'A';
  }
  const id = (interactive as HTMLElement).id;
  return id !== 'dashboard-main-btn' && id !== 'player-main-btn';
}

function handleSwipeGesture(): void {
  if (touchStartX < 35) return;
  const diffX = touchEndX - touchStartX;
  const diffY = Math.abs(touchEndY - touchStartY);
  if (Math.abs(diffX) > SWIPE_THRESHOLD && diffY < SWIPE_THRESHOLD) {
    const playerPage = document.getElementById('page-player');
    if (playerPage?.classList.contains('active')) {
      dispatch('dzikir:player-undo').catch(console.error);
    }
  }
}

export function disposeKeyboardShortcuts(): void {
  shortcutAbort?.abort();
  shortcutAbort = null;
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
}

export function initKeyboardShortcuts(): void {
  if (typeof document === 'undefined') return;
  disposeKeyboardShortcuts();
  shortcutAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const sig = shortcutAbort ? { signal: shortcutAbort.signal } : {};

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        const top = activeModalStack[activeModalStack.length - 1];
        if (top && typeof top.closeFn === 'function') {
          top.closeFn(false);
          return;
        }
        const timeModal = document.getElementById('time-input-modal');
        if (timeModal?.classList.contains('active')) {
          timeModal.classList.remove('active');
          return;
        }
      }

      if (isEditableTarget(e.target)) return;
      if (document.querySelector('.modal.active') || activeModalStack.length > 0) return;
      if (handleTablistKeyboard(e)) return;

      const dashEl = document.getElementById('page-dashboard');
      const playerEl = document.getElementById('page-player');
      const tasbihView = document.getElementById('tasbih-dashboard-view');
      const dashboardActive = Boolean(dashEl?.classList.contains('active'));
      const tasbihViewActive = dashboardActive && tasbihView?.style?.display !== 'none';
      const playerActive = Boolean(playerEl?.classList.contains('active'));

      if (e.key === ' ' || e.key === 'Enter') {
        if (!tasbihViewActive && !playerActive) return;
        if (isOtherInteractiveTarget(e.target)) return;
        e.preventDefault();
        if (tasbihViewActive) dispatch('tasbih:dashboard-main').catch(console.error);
        else if (playerActive) dispatch('dzikir:player-increment').catch(console.error);
      } else if ((e.key === 'r' || e.key === 'R' || e.code === 'KeyR') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (tasbihViewActive) {
          e.preventDefault();
          dispatch('tasbih:dashboard-reset').catch(console.error);
        }
      } else if (e.key === 'z' && (e.ctrlKey || e.metaKey) && playerActive) {
        e.preventDefault();
        dispatch('dzikir:player-undo').catch(console.error);
      }
    },
    sig
  );

  document.addEventListener(
    'touchstart',
    (e) => {
      const firstTouch = e.changedTouches[0];
      if (!firstTouch) return;
      touchStartX = firstTouch.screenX;
      touchStartY = firstTouch.screenY;
      const targetEl = e.target as Element | null;
      const target =
        targetEl && typeof targetEl.closest === 'function'
          ? targetEl.closest('#dashboard-main-btn, #player-main-btn')
          : null;
      if (target) {
        const now = Date.now();
        const tapLength = now - lastTapTime;
        if (tapLength < 300 && tapLength > 0) {
          if (e.cancelable) e.preventDefault();
          if (target.id === 'dashboard-main-btn') dispatch('tasbih:double-tap').catch(console.error);
          else if (target.id === 'player-main-btn') dispatch('dzikir:player-increment').catch(console.error);
        }
        lastTapTime = now;
        longPressTimer = setTimeout(() => {
          vibrate([50, 50, 50]);
          dispatch('settings:show-page', { arg: 'page-menu' }).catch(console.error);
        }, 800);
      }
    },
    { passive: false, ...sig }
  );

  document.addEventListener(
    'touchmove',
    () => {
      if (longPressTimer !== null) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    },
    { passive: true, ...sig }
  );

  document.addEventListener(
    'touchend',
    (e) => {
      if (longPressTimer !== null) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      const firstTouch = e.changedTouches[0];
      if (!firstTouch) return;
      touchEndX = firstTouch.screenX;
      touchEndY = firstTouch.screenY;
      handleSwipeGesture();
    },
    { passive: true, ...sig }
  );
}
