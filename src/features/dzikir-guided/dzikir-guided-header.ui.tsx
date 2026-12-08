import type { JSX } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import { cancelPlayerAutoSkip, confirmResetPlayer, getPlayerSourcePage } from './dzikir-guided.logic.js';

export function PlayerIcon({ id, size }: { id: string; size: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <use href={id} />
    </svg>
  );
}

interface DzikirPlayerHeaderProps {
  pageIndex: number;
  totalPages: number;
  playerType: string | null;
  playerId: string | number | null;
  resetDisabled: boolean;
}

export function DzikirPlayerHeader({
  pageIndex,
  totalPages,
  playerType,
  playerId,
  resetDisabled
}: DzikirPlayerHeaderProps): JSX.Element {
  return (
    <header class="top-bar">
      <button
        type="button"
        class="btn btn-icon"
        aria-label={t('btn_back')}
        onClick={() => {
          cancelPlayerAutoSkip();
          dispatch('settings:go-back', { fallback: getPlayerSourcePage() || 'page-menu' }).catch(console.error);
        }}
      >
        <PlayerIcon id="#icon-10" size={24} />
      </button>
      <div class="player-header-meta">
        <span id="player-reading-info" class="label-small text-sub" aria-live="polite" aria-atomic="true">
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
            <PlayerIcon id="#icon-34" size={20} />
          </button>
        )}
        <button
          type="button"
          class="btn btn-icon player-reset-btn"
          disabled={resetDisabled}
          aria-disabled={resetDisabled ? 'true' : 'false'}
          aria-label={t('restart_dzikir_aria')}
          onClick={() => confirmResetPlayer()}
        >
          <PlayerIcon id="#icon-18" size={20} />
        </button>
      </div>
    </header>
  );
}
