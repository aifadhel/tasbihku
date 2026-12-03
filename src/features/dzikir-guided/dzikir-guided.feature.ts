import { dispatch, registerCommand } from '../../app/command-bus.js';
import { applyTranslations, registerTranslations } from '../../shared/i18n.js';
import { getSessionData } from './dzikir-guided.data.js';
import guidedI18n from './dzikir-guided.i18n.json';
import {
  confirmResetPlayer,
  getPlayerSourcePage,
  goToNextPlayerPage,
  incrementPlayer,
  playerUndo,
  startPlayer,
  updatePlayerUI
} from './dzikir-guided.logic.js';
import { mountDzikirPlayer } from './dzikir-guided.ui.js';

export function initFeature(): void {
  registerTranslations(guidedI18n);
  applyTranslations();
  mountDzikirPlayer();

  registerCommand('dzikir:start-player', (payload) => {
    const obj = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : null;
    const type = typeof payload === 'string' ? payload : String(obj?.type ?? obj?.arg ?? '');
    const id = obj ? ((obj.id ?? obj.arg2 ?? null) as string | number | null) : null;
    startPlayer(type, id);
  });
  registerCommand('dzikir:get-session', (payload) => {
    const obj = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : null;
    return getSessionData(obj?.type as string | undefined, (obj?.id ?? null) as string | number | null);
  });
  registerCommand('dzikir:player-update', updatePlayerUI);
  registerCommand('dzikir:player-increment', incrementPlayer);
  registerCommand('dzikir:player-undo', playerUndo);
  registerCommand('dzikir:player-next', goToNextPlayerPage);
  registerCommand('dzikir:player-reset', confirmResetPlayer);
  registerCommand('dzikir:player-back', () =>
    dispatch('settings:go-back', { fallback: getPlayerSourcePage() || 'page-menu' })
  );
}
