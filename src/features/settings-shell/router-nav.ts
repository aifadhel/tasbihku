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
      if (p.id === pageId) p.classList.add('active');
      else p.classList.remove('active');
    }
  }

  runPageHook(pageId);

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

    if (activeModalStack.length > 0) {
      const topModal = activeModalStack.pop();
      if (topModal && typeof topModal.closeFn === 'function') {
        topModal.closeFn(true);
      }
      return;
    }

    const internalHistoryStack = getInternalHistoryStack();
    if (internalHistoryStack.length > 0) internalHistoryStack.pop();

    const navState = e.state as { pageId?: string } | null | undefined;
    if (navState?.pageId) {
      showPage(navState.pageId, false);
    } else if (window.location?.pathname && window.location.pathname.replace(/\/$/, '') === '/about') {
      showPage('page-about', false);
    } else {
      showPage('page-dashboard', false);
    }
  });
}

initRouterListeners();
