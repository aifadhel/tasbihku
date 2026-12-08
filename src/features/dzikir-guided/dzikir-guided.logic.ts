import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import azkarData from '../../data/azkar.json';
import { triggerCelebration } from '../../shared/dom-effects.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { getSessionData } from './dzikir-guided.data.js';
import { bumpPlayerRevision, playerFading } from './dzikir-guided.store.js';

let playerAutoSkipTimeout: ReturnType<typeof setTimeout> | null = null;
let lastPlayerTapTime = 0;
let playerSourcePage = 'page-menu';

export function cancelPlayerAutoSkip(): void {
  if (playerAutoSkipTimeout) {
    clearTimeout(playerAutoSkipTimeout);
    playerAutoSkipTimeout = null;
  }
}

export function getPlayerSourcePage(): string {
  return playerSourcePage;
}

export function resetPlayerDebounceForTest(): void {
  lastPlayerTapTime = 0;
}

export function updatePlayerUI(): void {
  const session = getSessionData(state.playerType, state.playerId);
  if (session.pages.length > 0 && state.playerIndex >= session.pages.length) {
    state.playerIndex = session.pages.length - 1;
  }
  bumpPlayerRevision();
}

export function startPlayer(type: string, id: string | number | null = null): void {
  dispatch('habits:track-activity').catch(() => {});
  if (playerAutoSkipTimeout) {
    clearTimeout(playerAutoSkipTimeout);
    playerAutoSkipTimeout = null;
  }
  playerFading.value = false;
  state.playerType = type;
  state.playerId = id;
  state.playerIndex = 0;
  state.playerCount = 0;
  saveState();

  if (typeof document !== 'undefined') {
    const activePageEl = document.querySelector('.page.active');
    if (activePageEl?.id && activePageEl.id !== 'page-player') {
      playerSourcePage = activePageEl.id;
    }
  }

  const session = getSessionData(type, id);
  if (!session.pages || session.pages.length === 0) {
    dispatch('ui:show-modal', {
      title: t('modal_empty_title'),
      message: t('modal_empty_msg'),
      isAlert: true
    }).catch(() => {});
    return;
  }
  updatePlayerUI();
  dispatch('settings:show-page', { arg: 'page-player' }).catch(() => {});
}

export function incrementPlayer(): boolean {
  const now = Date.now();
  if (now - lastPlayerTapTime < 60) return false;
  lastPlayerTapTime = now;

  const session = getSessionData(state.playerType, state.playerId);
  if (!session.pages || session.pages.length === 0) return false;

  const currentPage = session.pages[state.playerIndex];
  if (!currentPage) return false;
  const target = currentPage.target ?? 1;

  if (state.playerCount < target) {
    state.playerCount += 1;
    saveState();
    ports.media.playTapSound();
    updatePlayerUI();

    if (state.playerCount >= target) {
      ports.media.vibrate([35, 45, 35]);
      triggerCelebration();
      if (currentPage.arabic) {
        const prefix = currentPage.arabic.substring(0, 15);
        const libMatch = azkarData.find((a) => a.arabic && a.arabic.substring(0, 15) === prefix);
        if (libMatch) {
          dispatch('habits:check-linked', { linkedId: `library-${libMatch.id}` }).catch(() => {});
        }
      }
      if (playerAutoSkipTimeout) clearTimeout(playerAutoSkipTimeout);
      playerAutoSkipTimeout = setTimeout(() => goToNextPlayerPage(), 1000);
    } else if (state.vibrationInterval > 0 && state.playerCount % state.vibrationInterval === 0) {
      ports.media.vibrate([40, 40]);
    } else {
      ports.media.vibrate(15);
    }
  }
  return true;
}

export function playerUndo(): void {
  cancelPlayerAutoSkip();
  ports.media.vibrate([30, 50, 30]);
  if (state.playerCount > 0) {
    state.playerCount -= 1;
    saveState();
    updatePlayerUI();
  } else if (state.playerIndex > 0) {
    state.playerIndex -= 1;
    const prevPage = getSessionData(state.playerType, state.playerId).pages[state.playerIndex];
    state.playerCount = Math.max(0, (prevPage?.target ?? 1) - 1);
    saveState();
    updatePlayerUI();
  }
}

export function goToNextPlayerPage(): void {
  if (playerAutoSkipTimeout) {
    clearTimeout(playerAutoSkipTimeout);
    playerAutoSkipTimeout = null;
  }
  const session = getSessionData(state.playerType, state.playerId);
  const pages = session.pages;

  if (state.playerIndex < pages.length - 1) {
    if (typeof document !== 'undefined') {
      playerFading.value = true;
      setTimeout(() => {
        state.playerIndex += 1;
        state.playerCount = 0;
        saveState();
        updatePlayerUI();
        playerFading.value = false;
      }, 150);
    } else {
      state.playerIndex += 1;
      state.playerCount = 0;
      saveState();
      updatePlayerUI();
    }
    return;
  }

  if (state.playerType === 'pagi' || state.playerType === 'petang' || state.playerType === 'wirid') {
    dispatch('habits:check-linked', { linkedId: `guided-${state.playerType}`, notifyStacking: true }).catch(() => {});
  } else if (state.playerType === 'custom') {
    dispatch('habits:check-linked', { linkedId: `custom-${state.playerId}`, notifyStacking: true }).catch(() => {});
  }

  dispatch('ui:show-modal', {
    title: t('modal_celebration_title'),
    message: t('modal_celebration_msg', { name: session.name }),
    onYes: () => dispatch('settings:go-back', { fallback: playerSourcePage || 'page-menu' }).catch(() => {})
  }).catch(() => {});
}

export function confirmResetPlayer(): void {
  if (state.playerCount === 0 && state.playerIndex === 0) return;
  dispatch('ui:show-modal', {
    title: t('modal_reset_confirm_title'),
    message: t('modal_reset_confirm_msg'),
    onYes: () => {
      state.playerIndex = 0;
      state.playerCount = 0;
      if (playerAutoSkipTimeout) {
        clearTimeout(playerAutoSkipTimeout);
        playerAutoSkipTimeout = null;
      }
      saveState();
      updatePlayerUI();
    }
  }).catch(() => {});
}
