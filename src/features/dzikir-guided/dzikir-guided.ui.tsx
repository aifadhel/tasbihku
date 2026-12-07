import './dzikir-guided.css';
import './dzikir-player.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { dispatch } from '../../app/command-bus.js';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { getLocalizedText } from './dzikir-guided.data.js';
import { confirmResetPlayer, getPlayerSourcePage, incrementPlayer, playerUndo } from './dzikir-guided.logic.js';
import {
  playerCurrentPage,
  playerFading,
  playerProgressPct,
  playerSafeIndex,
  playerSession,
  playerUndoDisabled
} from './dzikir-guided.store.js';

export function DzikirPlayerView(): JSX.Element {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLDivElement | null>(null);
  const session = playerSession.value;
  const pageIndex = playerSafeIndex.value;
  const currentPage = playerCurrentPage.value;
  const lang = stateSignals.language.value;
  const count = stateSignals.playerCount.value;
  const target = Math.max(currentPage?.target ?? 1, 1);
  const progressPct = playerProgressPct.value;
  const undoDisabled = playerUndoDisabled.value;
  const fading = playerFading.value;
  const playerType = stateSignals.playerType.value;
  const playerId = stateSignals.playerId.value;

  useEffect(() => {
    const scrollViewport = scrollRef.current;
    if (scrollViewport) scrollViewport.scrollTop = 0;
  }, [pageIndex, playerType, playerId]);

  useEffect(() => {
    const el = counterRef.current;
    if (!el || count === 0) return;
    el.classList.remove('count-pop-animation');
    void el.offsetWidth;
    el.classList.add('count-pop-animation');
  }, [count]);

  const arabic = currentPage?.arabic || '';
  const latin = currentPage?.latin || '';
  const translation = currentPage ? getLocalizedText(currentPage.translation, lang) : '';
  const reference = currentPage ? getLocalizedText(currentPage.reference, lang) : '';
  const targetText = t('player_target_format', { target });
  const totalPages = Math.max(session.pages.length, 1);

  return (
    <>
      <header class="top-bar">
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t('btn_back')}
          onClick={() => {
            dispatch('settings:go-back', { fallback: getPlayerSourcePage() || 'page-menu' }).catch(console.error);
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-10" />
          </svg>
        </button>
        <div class="player-header-meta">
          <span id="player-reading-info" class="label-small text-sub">
            {`${pageIndex + 1} / ${totalPages}`}
          </span>
        </div>
        <div class="player-header-actions">
          {playerType === 'custom' && playerId !== null && (
            <button
              type="button"
              class="btn btn-icon player-share-btn"
              aria-label={t('player_share_aria')}
              onClick={() => dispatch('dzikir:share', { id: playerId, pageIndex }).catch(() => {})}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <use href="#icon-34" />
              </svg>
            </button>
          )}
          <button
            type="button"
            class="btn btn-icon player-reset-btn"
            aria-label={t('restart_dzikir_aria')}
            onClick={() => confirmResetPlayer()}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-18" />
            </svg>
          </button>
        </div>
      </header>

      <div
        id="player-scroll-viewport"
        class="player-scroll-viewport"
        data-feature="dzikir-guided"
        data-part="player-viewport"
        ref={scrollRef}
      >
        <h2 id="player-title" class="title-medium">
          {session.name}
        </h2>
        <div id="player-text-container" style={{ opacity: fading ? 0 : 1 }}>
          <div
            id="player-arabic"
            class="arabic-text"
            lang="ar"
            dir="rtl"
            style={{ display: arabic ? 'block' : 'none' }}
          >
            {arabic}
          </div>
          <div id="player-latin" class="text-sub" style={{ display: latin ? 'block' : 'none' }}>
            {latin}
          </div>
          <div id="player-translation" class="text-sub" style={{ display: translation ? 'block' : 'none' }}>
            {translation}
          </div>
        </div>
        <div id="player-reference" class="text-sub" style={{ display: reference ? 'block' : 'none' }}>
          {reference}
        </div>
      </div>

      <div id="player-bottom-bar" class="player-bottom-bar" data-part="player-deck">
        <div
          class="progress-track player-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={count}
          aria-label={targetText}
        >
          <div id="player-progress" class="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div class="player-controls-deck">
          <button
            type="button"
            id="player-undo-btn"
            class="btn player-deck-btn-undo"
            disabled={undoDisabled}
            aria-disabled={undoDisabled ? 'true' : 'false'}
            aria-label={t('undo_aria')}
            onClick={() => playerUndo()}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-19" />
            </svg>
          </button>

          <div class="player-counter-badge" aria-live="polite">
            <div id="player-counter" ref={counterRef} class="display-medium player-counter-digits">
              {stateSignals.playerCount}
            </div>
            <div id="player-target-display" class="label-small text-sub player-target-chip">
              {targetText}
            </div>
          </div>

          <div class="fab-container player-deck-fab-container">
            <button
              type="button"
              id="player-main-btn"
              class="btn btn-fab-extended player-deck-tap-btn"
              aria-label={t('player_tap_aria')}
              onClick={() => incrementPlayer()}
            >
              <span class="fab-emoji player-deck-emoji">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <use href="#icon-8" />
                </svg>
              </span>
              <span class="fab-label player-deck-label">{t('btn_tap')}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

let slotRegistered = false;

export function mountDzikirPlayer(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('player-view', () => <DzikirPlayerView />, 10);
}
