import { computed, signal } from '@preact/signals';
import type { DzikirPage } from '../../shared/state.schema.js';
import { stateSignals } from '../../shared/store.js';
import { getSessionData, type SessionData } from './dzikir-guided.data.js';

export const playerFading = signal(false);
export const playerRevision = signal(0);

export const playerSession = computed<SessionData>(() => {
  void playerRevision.value;
  void stateSignals.language.value;
  void stateSignals.customList.value;
  void stateSignals.guidedData.value;
  return getSessionData(stateSignals.playerType.value, stateSignals.playerId.value);
});

export const playerSafeIndex = computed<number>(() => {
  const len = playerSession.value.pages.length;
  if (len === 0) return 0;
  return Math.min(Math.max(0, stateSignals.playerIndex.value), len - 1);
});

export const playerCurrentPage = computed<DzikirPage | null>(() => {
  const pages = playerSession.value.pages;
  if (pages.length === 0) return null;
  return pages[playerSafeIndex.value] ?? null;
});

export const playerProgressPct = computed<number>(() => {
  const page = playerCurrentPage.value;
  if (!page) return 0;
  const target = Math.max(page.target ?? 1, 1);
  return Math.min((stateSignals.playerCount.value / target) * 100, 100);
});

export const playerUndoDisabled = computed<boolean>(
  () => stateSignals.playerIndex.value === 0 && stateSignals.playerCount.value === 0
);

export function bumpPlayerRevision(): void {
  playerRevision.value += 1;
}
