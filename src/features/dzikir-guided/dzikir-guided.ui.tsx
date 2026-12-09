import './dzikir-guided.css';
import './dzikir-player.css';

import type { JSX } from 'preact';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { createPrecisionTapHandler, triggerTapPop } from '../../app/tap-precision.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { getLocalizedText } from './dzikir-guided.data.js';
import { incrementPlayer, playerUndo } from './dzikir-guided.logic.js';
import {
  playerCurrentPage,
  playerFading,
  playerProgressPct,
  playerSafeIndex,
  playerSession,
  playerUndoDisabled
} from './dzikir-guided.store.js';
import { DzikirPlayerHeader, PlayerIcon } from './dzikir-guided-header.ui.js';

export function DzikirPlayerView(): JSX.Element {
  const scrollRef = useRef<HTMLElement | null>(null);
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
  const tapHandlers = useMemo(
    () =>
      createPrecisionTapHandler(() => {
        incrementPlayer();
      }),
    []
  );

  useEffect(() => {
    const scrollViewport = scrollRef.current;
    if (scrollViewport) scrollViewport.scrollTop = 0;
  }, [pageIndex, playerType, playerId]);

  useEffect(() => {
    if (count === 0) return;
    triggerTapPop(counterRef.current, count >= target);
  }, [count, target]);

  const arabic = currentPage?.arabic || '';
  const latin = currentPage?.latin || '';
  const translation = currentPage ? getLocalizedText(currentPage.translation, lang) : '';
  const reference = currentPage ? getLocalizedText(currentPage.reference, lang) : '';
  const targetText = t('player_target_format', { target });
  const totalPages = Math.max(session.pages.length, 1);
  const resetDisabled = count === 0 && pageIndex === 0;

  return (
    <>
      <DzikirPlayerHeader
        pageIndex={pageIndex}
        totalPages={totalPages}
        playerType={playerType}
        playerId={playerId}
        resetDisabled={resetDisabled}
      />

      <section
        id="player-scroll-viewport"
        class="player-scroll-viewport"
        aria-label={session.name || t('player_title_default')}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable region must be keyboard focusable
        tabIndex={0}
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
      </section>

      <div id="player-bottom-bar" class="player-bottom-bar" data-part="player-deck">
        <div
          class="progress-track player-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={count}
          aria-valuetext={`${count} / ${target}`}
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
            <PlayerIcon id="#icon-19" size={24} />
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
              {...tapHandlers}
            >
              <span class="fab-emoji player-deck-emoji">
                <PlayerIcon id="#icon-8" size={28} />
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
