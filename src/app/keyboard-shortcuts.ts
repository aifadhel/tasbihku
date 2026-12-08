import { vibrate } from '../shared/media.js';
import { dispatch } from './command-bus.js';
import { activeModalStack } from './slots.js';

let playerSwipeStart: Touch | undefined;
let lastTapTime = 0;
let longPressTimer: ReturnType<typeof setTimeout> | null = null;
let shortcutAbort: AbortController | null = null;
const SWIPE_THRESHOLD = 50;

export function handleTablistKeyboard(e: {
  key: string;
  defaultPrevented?: boolean;
  preventDefault: () => void;
}): boolean {
  if (typeof document === 'undefined' || e.defaultPrevented) return false;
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

const INTERACTIVE_SELECTOR =
  'button, a[href], summary, details, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"], [role="slider"], [tabindex]:not([tabindex="-1"])';

function isOtherInteractiveTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const interactive = typeof el.closest === 'function' ? el.closest(INTERACTIVE_SELECTOR) : null;
  if (!interactive) {
    const tag = el.tagName?.toUpperCase();
    return tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY';
  }
  const id = (interactive as HTMLElement).id;
  return id !== 'dashboard-main-btn' && id !== 'player-main-btn' && id !== 'player-scroll-viewport';
}

function clearLongPress(): void {
  if (longPressTimer !== null) clearTimeout(longPressTimer);
  longPressTimer = null;
}

function cancelTouch(): void {
  clearLongPress();
  playerSwipeStart = undefined;
}

function onTouchStart(event: TouchEvent): void {
  cancelTouch();
  const target = event.target;
  const touch = event.changedTouches[0];
  if (!(target instanceof Element) || !touch || event.touches.length !== 1 || activeModalStack.length) return;

  if (target.closest('#page-player.active') && !isOtherInteractiveTarget(target)) {
    playerSwipeStart = touch;
  }

  const action = target.closest('#dashboard-main-btn, #player-main-btn');
  if (!action) return;
  const now = Date.now();
  const tapLength = now - lastTapTime;
  if (tapLength < 300 && tapLength > 0) {
    if (action.id === 'dashboard-main-btn') dispatch('tasbih:double-tap').catch(console.error);
    else dispatch('dzikir:player-increment').catch(console.error);
  }
  lastTapTime = now;
  longPressTimer = setTimeout(() => {
    if (activeModalStack.length > 0) return;
    vibrate([50, 50, 50]);
    dispatch('settings:show-page', { arg: 'page-menu' }).catch(console.error);
  }, 800);
}

function onTouchEnd(event: TouchEvent): void {
  const start = playerSwipeStart;
  cancelTouch();
  const end = event.changedTouches[0];
  if (!start || !end || end.identifier !== start.identifier || activeModalStack.length || start.clientX < 35) {
    return;
  }
  if (!document.elementFromPoint(end.clientX, end.clientY)?.closest('#page-player.active')) return;
  const horizontalDistance = Math.abs(end.clientX - start.clientX);
  const verticalDistance = Math.abs(end.clientY - start.clientY);
  if (horizontalDistance > SWIPE_THRESHOLD && verticalDistance < SWIPE_THRESHOLD) {
    dispatch('dzikir:player-undo').catch(console.error);
  }
}

export function disposeKeyboardShortcuts(): void {
  shortcutAbort?.abort();
  shortcutAbort = null;
  cancelTouch();
  lastTapTime = 0;
}

export function initKeyboardShortcuts(): void {
  if (typeof document === 'undefined') return;
  disposeKeyboardShortcuts();
  shortcutAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const sig = shortcutAbort ? { signal: shortcutAbort.signal } : {};

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        const top = activeModalStack[activeModalStack.length - 1];
        if (top && typeof top.closeFn === 'function') {
          top.closeFn(false);
          return;
        }
      }

      if (isEditableTarget(e.target)) return;
      if (activeModalStack.length > 0 || document.querySelector('.m3-modal-overlay.active')) return;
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

  document.addEventListener('touchstart', onTouchStart, { passive: true, ...sig });
  document.addEventListener('touchmove', clearLongPress, { passive: true, ...sig });
  document.addEventListener('touchend', onTouchEnd, { passive: true, ...sig });
  document.addEventListener('touchcancel', cancelTouch, { passive: true, ...sig });
}
