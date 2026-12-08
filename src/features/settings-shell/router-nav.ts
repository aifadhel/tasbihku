import { focusPage } from '../../app/modal-focus.js';
import {
  activeModalStack,
  commitPendingModalSwap,
  consumePendingModalBack,
  consumePendingModalSwap,
  getInternalHistoryStack,
  registerModalClose,
  registerModalOpen,
  runPageHook,
  swapModal
} from '../../app/slots.js';
import { type ModalCallback, modalState } from './settings-shell.store.js';

let popstateBound = false;

const getPageUrl = (pageId: string): string =>
  pageId === 'page-about' ? '/about' : pageId === 'page-dashboard' ? '/' : `#${pageId}`;

export function showPage(pageId: string, pushToHistory = true): void {
  const internalHistoryStack = getInternalHistoryStack();
  if (typeof document !== 'undefined') {
    const currentActive = document.querySelector('.page.active');
    if (currentActive && currentActive.id === pageId) return;

    for (const p of document.querySelectorAll('.page')) {
      const active = p.id === pageId;
      p.classList.toggle('active', active);
      (p as HTMLElement).inert = !active;
    }
  }

  runPageHook(pageId);
  focusPage(pageId);

  if (pushToHistory) {
    const targetUrl = getPageUrl(pageId);
    if (typeof history !== 'undefined') {
      if (consumePendingModalSwap() && typeof history.replaceState === 'function') {
        history.replaceState({ pageId }, '', targetUrl);
      } else if (typeof history.pushState === 'function') {
        history.pushState({ pageId }, '', targetUrl);
      }
    }
    internalHistoryStack.push(pageId);
  }
}

export function goBack(fallbackPage = 'page-dashboard'): void {
  if (activeModalStack.length > 0) {
    const topModal = activeModalStack[activeModalStack.length - 1];
    if (topModal && typeof topModal.closeFn === 'function') {
      topModal.closeFn(false);
    }
    return;
  }

  const internalHistoryStack = getInternalHistoryStack();
  if (internalHistoryStack.length > 0) {
    if (typeof history !== 'undefined' && typeof history.back === 'function') {
      history.back();
    } else {
      internalHistoryStack.pop();
      showPage(fallbackPage, false);
    }
  } else {
    consumePendingModalSwap();
    const targetUrl = getPageUrl(fallbackPage);
    if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
      history.replaceState({ pageId: fallbackPage }, '', targetUrl);
    }
    showPage(fallbackPage, false);
  }
}

export function showModal(
  title: string,
  message: string,
  yesCallback: ModalCallback = null,
  isAlert = false,
  noCallback: (() => void) | null = null
): void {
  modalState.value = {
    open: true,
    title,
    message,
    isAlert,
    onYes: yesCallback,
    onNo: noCallback
  };
  registerModalOpen('modal-overlay', closeModal);
}

export function confirmActiveModal(): void {
  const yesCb = modalState.value.onYes;
  modalState.value = { ...modalState.value, open: false, onYes: null, onNo: null };
  if (yesCb) {
    swapModal('modal-overlay');
    try {
      void yesCb();
    } finally {
      commitPendingModalSwap();
    }
  } else {
    registerModalClose('modal-overlay', false);
  }
}

export function closeModal(fromPopstate = false): void {
  const cancelCb = modalState.value.onNo;
  modalState.value = { ...modalState.value, open: false, onYes: null, onNo: null };
  if (!fromPopstate && cancelCb) {
    swapModal('modal-overlay');
    try {
      cancelCb();
    } finally {
      commitPendingModalSwap();
    }
  } else {
    registerModalClose('modal-overlay', fromPopstate);
    if (cancelCb) cancelCb();
  }
}

export function initRouterListeners(): void {
  if (popstateBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  popstateBound = true;

  window.addEventListener('popstate', (e: PopStateEvent) => {
    if (consumePendingModalBack()) {
      return;
    }

    const navState = e.state as { pageId?: string; modal?: string } | null | undefined;
    const topModal = activeModalStack.at(-1);
    if (topModal) {
      if (navState?.modal === topModal.id) return;
      registerModalClose(topModal.id, true);
      topModal.closeFn(true);
      return;
    }

    // Forward can revisit a dismissed dialog. Its callback and input were local to the old dialog.
    if (navState?.modal) {
      if (navState.pageId) showPage(navState.pageId, false);
      return;
    }

    const targetPage =
      navState?.pageId ??
      (window.location?.pathname && window.location.pathname.replace(/\/$/, '') === '/about'
        ? 'page-about'
        : 'page-dashboard');
    if (navState?.pageId && document.querySelector('.page.active')?.id === navState.pageId) return;

    const internalHistoryStack = getInternalHistoryStack();
    const matchIdx = internalHistoryStack.lastIndexOf(targetPage);
    if (matchIdx !== -1) {
      internalHistoryStack.length = matchIdx + 1;
    } else if (targetPage === 'page-dashboard') {
      internalHistoryStack.length = 0;
    } else {
      internalHistoryStack.push(targetPage);
    }

    showPage(targetPage, false);
  });
}

initRouterListeners();
