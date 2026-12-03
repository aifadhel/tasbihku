import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import type { AppState } from '../../shared/state-defaults.js';
import { saveState, state } from '../../shared/store.js';

export function switchAppMode(mode: AppState['appMode'], save = true): void {
  state.appMode = mode;
  if (save) saveState();
  if (typeof document === 'undefined') return;

  const tasbihView = document.getElementById('tasbih-dashboard-view');
  const habitView = document.getElementById('habit-dashboard-view');
  if (tasbihView && habitView) {
    if (mode === 'tasbih') {
      tasbihView.style.display = 'flex';
      habitView.style.display = 'none';
      if (state.keepScreenOn) void ports.system.requestWakeLock();
    } else {
      tasbihView.style.display = 'none';
      habitView.style.display = 'flex';
      ports.system.releaseWakeLock();
      dispatch('habits:render').catch(() => {});
    }
  }

  if (mode !== 'tasbih') {
    const hintEl = document.getElementById('sound-device-hint');
    if (hintEl) hintEl.style.display = 'none';
  }
}

export function updateResetButtonState(): void {
  // Handled reactively by Preact computed signal `dashboardResetEnabled` in tasbih-counter.
}

export function switchDashboardMode(mode: AppState['dashboardMode']): void {
  ports.media.vibrate(12);
  state.dashboardMode = mode;
  saveState();
  dispatch('tasbih:stopwatch-stop').catch(() => {});
  dispatch('tasbih:timer-stop').catch(() => {});
  if (mode === 'stopwatch') dispatch('tasbih:stopwatch-ui').catch(() => {});
  else if (mode === 'timer') dispatch('tasbih:timer-ui').catch(() => {});
}

export function syncLocalizedModeLabels(): void {
  const mode = state.dashboardMode || 'counting';
  if (mode === 'stopwatch') dispatch('tasbih:stopwatch-ui').catch(() => {});
  else if (mode === 'timer') dispatch('tasbih:timer-ui').catch(() => {});
}
