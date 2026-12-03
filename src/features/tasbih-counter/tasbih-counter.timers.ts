import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, saveStateImmediate, state } from '../../shared/store.js';
import { notifyShowModal } from './tasbih-counter.logic.js';
import {
  formatDuration,
  timeModalState,
  timerRemainingSec,
  timerRunning,
  timerTargetSec
} from './tasbih-counter.store.js';

export { formatDuration };

let timerIntervalId: ReturnType<typeof setInterval> | null = null;

export function updateTimerUI(): void {
  timerRunning.value = Boolean(state.timer.running);
  timerTargetSec.value = state.timer.targetDuration ?? null;
  timerRemainingSec.value = state.timer.remainingTime ?? null;
  dispatch('ui:update-reset-btn').catch(() => {});
}

export function stopTimer(): void {
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  state.timer.running = false;
  timerRunning.value = false;
  updateTimerUI();
  ports.media.vibrate([30, 30]);
  saveStateImmediate();
}

export function completeTimer(): void {
  stopTimer();
  ports.media.vibrate([500, 200, 500, 200, 500, 200, 1000, 200, 1000]);
  void notifyShowModal(t('modal_timer_done_title'), t('modal_timer_done_msg'), null, true);
  dispatch('habits:notify-timer').catch(() => {});
}

export function startTimer(): void {
  if ((state.timer.remainingTime ?? 0) <= 0) {
    state.timer.remainingTime = state.timer.targetDuration;
  }
  state.timer.running = true;
  timerRunning.value = true;
  timerRemainingSec.value = state.timer.remainingTime ?? 0;

  if (timerIntervalId) clearInterval(timerIntervalId);
  timerIntervalId = setInterval(() => {
    const next = (state.timer.remainingTime ?? 0) - 1;
    state.timer.remainingTime = next;
    timerRemainingSec.value = next;
    if (next > 0 && next % 60 === 0) ports.media.vibrate([30, 50, 30]);
    if (next <= 0) completeTimer();
  }, 1000);

  updateTimerUI();
  ports.media.vibrate(15);
  saveState();
}

export function toggleTimer(): void {
  if (state.timer.running) stopTimer();
  else if (!state.timer.targetDuration) {
    void notifyShowModal(t('modal_timer_setup_title'), t('modal_timer_setup_msg'), null, true);
  } else startTimer();
}

export function setTimerPreset(seconds: number): void {
  if (state.timer.running) stopTimer();
  state.timer.targetDuration = seconds;
  state.timer.remainingTime = seconds;
  updateTimerUI();
  saveState();
  ports.media.vibrate(15);
}

export function promptCustomTimer(): void {
  if (state.timer.running) return;
  const total = state.timer.targetDuration || 300;
  timeModalState.value = {
    open: true,
    minutes: Math.floor(total / 60)
      .toString()
      .padStart(2, '0'),
    seconds: (total % 60).toString().padStart(2, '0')
  };
  registerModalOpen('time-input-modal', closeTimeInputModal);
}

export function closeTimeInputModal(fromPopstate = false): void {
  timeModalState.value = { ...timeModalState.value, open: false };
  registerModalClose('time-input-modal', fromPopstate);
}

export function applyTimeInputModal(explicitMinutes?: string, explicitSeconds?: string): void {
  const mRaw = explicitMinutes !== undefined ? explicitMinutes : timeModalState.value.minutes;
  const sRaw = explicitSeconds !== undefined ? explicitSeconds : timeModalState.value.seconds;
  const m = Number.parseInt(mRaw || '0', 10) || 0;
  const s = Number.parseInt(sRaw || '0', 10) || 0;
  const total = m * 60 + s;
  if (total > 0) {
    setTimerPreset(total);
    closeTimeInputModal(false);
  } else {
    void notifyShowModal(t('modal_timer_error_title'), t('modal_timer_error_msg'), null, true);
  }
}

export function resetTimer(): void {
  if (state.timer.targetDuration === null && state.timer.remainingTime === null && !state.timer.running) return;
  void notifyShowModal(t('modal_reset_timer_title'), t('modal_reset_timer_msg'), () => {
    if (state.timer.running) stopTimer();
    state.timer.targetDuration = null;
    state.timer.remainingTime = null;
    updateTimerUI();
    dispatch('ui:update-reset-btn').catch(() => {});
    saveState();
    ports.media.vibrate(20);
  });
}
