export interface SheetModalHandle {
  id: string;
  closeFn: (fromPopstate?: boolean) => void;
}

const DISMISS_DISTANCE_PX = 96;
const FLICK_DISTANCE_PX = 48;
const FLICK_VELOCITY_PX_MS = 0.4;
const AXIS_LOCK_PX = 10;

interface SheetDragState {
  sheet: HTMLElement;
  modalId: string;
  startX: number;
  startY: number;
  startTime: number;
  lastY: number;
  axis: 'pending' | 'y' | 'x';
}

let gestureAbort: AbortController | null = null;
let drag: SheetDragState | null = null;
let readTopModal: () => SheetModalHandle | undefined = () => undefined;

function isNarrowSheetViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof window.innerWidth === 'number' ? window.innerWidth < 600 : false;
}

function resetSheetTransform(sheet: HTMLElement): void {
  sheet.style.transition = '';
  sheet.style.transform = '';
}

function onTouchStart(event: TouchEvent): void {
  drag = null;
  if (!isNarrowSheetViewport() || event.touches.length !== 1) return;
  const target = event.target;
  const touch = event.changedTouches[0];
  if (!(target instanceof Element) || !touch) return;
  if (target.closest('input, textarea, select, [role="slider"]')) return;

  const sheet = target.closest('.m3-sheet-dialog');
  const overlay = sheet?.closest('.m3-modal-overlay.active');
  const topModal = readTopModal();
  if (!(sheet instanceof HTMLElement) || !(overlay instanceof HTMLElement) || !topModal || overlay.id !== topModal.id) {
    return;
  }

  const nearHandle = touch.clientY - sheet.getBoundingClientRect().top <= 44;
  if (sheet.scrollTop > 0 && !nearHandle) return;

  drag = {
    sheet,
    modalId: topModal.id,
    startX: touch.clientX,
    startY: touch.clientY,
    startTime: Date.now(),
    lastY: touch.clientY,
    axis: 'pending'
  };
}

function onTouchMove(event: TouchEvent): void {
  if (!drag || event.touches.length !== 1) {
    if (drag) {
      resetSheetTransform(drag.sheet);
      drag = null;
    }
    return;
  }
  const touch = event.changedTouches[0];
  if (!touch) return;

  const dx = touch.clientX - drag.startX;
  const dy = touch.clientY - drag.startY;
  if (drag.axis === 'pending') {
    if (Math.abs(dx) < AXIS_LOCK_PX && Math.abs(dy) < AXIS_LOCK_PX) return;
    if (Math.abs(dx) > Math.abs(dy) || dy <= 0) {
      drag = null;
      return;
    }
    drag.axis = 'y';
  }
  if (dy <= 0) {
    resetSheetTransform(drag.sheet);
    return;
  }
  drag.lastY = touch.clientY;
  drag.sheet.style.transition = 'none';
  drag.sheet.style.transform = `translateY(${Math.round(dy)}px)`;
}

function finishDrag(dismiss: boolean): void {
  const current = drag;
  drag = null;
  if (!current) return;
  const dy = current.lastY - current.startY;
  const elapsed = Math.max(1, Date.now() - current.startTime);
  const velocity = dy / elapsed;
  resetSheetTransform(current.sheet);
  if (!dismiss || current.axis !== 'y') return;
  if (dy >= DISMISS_DISTANCE_PX || (dy >= FLICK_DISTANCE_PX && velocity >= FLICK_VELOCITY_PX_MS)) {
    const topModal = readTopModal();
    if (topModal && topModal.id === current.modalId) topModal.closeFn(false);
  }
}

export function initSheetGestures(getTopModal?: () => SheetModalHandle | undefined): void {
  if (getTopModal) readTopModal = getTopModal;
  if (typeof document === 'undefined') return;
  const root = document.getElementById('app-modals-root');
  if (!root || typeof root.addEventListener !== 'function') return;
  gestureAbort?.abort();
  drag = null;
  gestureAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const opts = gestureAbort ? { passive: true, signal: gestureAbort.signal } : { passive: true };
  root.addEventListener('touchstart', onTouchStart, opts);
  root.addEventListener('touchmove', onTouchMove, opts);
  root.addEventListener('touchend', () => finishDrag(true), opts);
  root.addEventListener('touchcancel', () => finishDrag(false), opts);
}
