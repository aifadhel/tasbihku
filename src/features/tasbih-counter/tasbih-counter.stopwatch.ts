import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { saveState, saveStateImmediate, state } from '../../shared/store.js';
import { formatTime, stopwatchElapsedMs, stopwatchRunning } from './tasbih-counter.store.js';

export { formatTime };

let stopwatchIntervalId: ReturnType<typeof setInterval> | null = null;
let stopwatchLastVibrateMinute = 0;
let activeStartTime = 0;

export function updateStopwatchUI(): void {
  stopwatchRunning.value = Boolean(state.stopwatch.running);
  if (!stopwatchRunning.value) {
    stopwatchElapsedMs.value = state.stopwatch.elapsedTime || 0;
  }
  dispatch('ui:update-reset-btn').catch(() => {});
}

export function startStopwatch(): void {
  const initialElapsed = stopwatchElapsedMs.peek() || state.stopwatch.elapsedTime || 0;
  activeStartTime = Date.now() - initialElapsed;
  state.stopwatch.running = true;
  state.stopwatch.startTime = activeStartTime;
  stopwatchRunning.value = true;
  stopwatchLastVibrateMinute = Math.floor(initialElapsed / 30000);

  if (stopwatchIntervalId) clearInterval(stopwatchIntervalId);
  stopwatchIntervalId = setInterval(() => {
    const elapsed = Date.now() - activeStartTime;
    stopwatchElapsedMs.value = elapsed;
    const interval = Math.floor(elapsed / 30000);
    if (interval > stopwatchLastVibrateMinute) {
      ports.media.vibrate([30, 50, 30]);
      stopwatchLastVibrateMinute = interval;
    }
  }, 10);

  updateStopwatchUI();
  ports.media.vibrate(15);
  saveState();
}

export function stopStopwatch(): void {
  if (stopwatchIntervalId) {
    clearInterval(stopwatchIntervalId);
    stopwatchIntervalId = null;
  }
  state.stopwatch.running = false;
  state.stopwatch.elapsedTime = stopwatchElapsedMs.peek();
  stopwatchRunning.value = false;
  updateStopwatchUI();
  ports.media.vibrate([30, 30]);
  saveStateImmediate();
}

export function toggleStopwatch(): void {
  if (state.stopwatch.running) stopStopwatch();
  else startStopwatch();
}

export function resetStopwatch(): void {
  if (stopwatchElapsedMs.value === 0 && state.stopwatch.elapsedTime === 0 && !state.stopwatch.running) return;
  dispatch('ui:show-modal', {
    title: t('modal_reset_stopwatch_title'),
    message: t('modal_reset_stopwatch_msg'),
    onYes: () => {
      if (state.stopwatch.running) stopStopwatch();
      stopwatchElapsedMs.value = 0;
      state.stopwatch.elapsedTime = 0;
      dispatch('ui:update-reset-btn').catch(() => {});
      saveState();
      ports.media.vibrate(20);
    }
  }).catch(() => {});
}
