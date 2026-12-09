import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import type { AppState } from '../../shared/state-defaults.js';
import { saveState, state } from '../../shared/store.js';
import { hydrateThemeOverrides } from './theme-customizer.js';

export function switchAppMode(mode: AppState['appMode'], save = true): void {
  state.appMode = mode;
  if (save) saveState();
  if (typeof document === 'undefined') return;
  hydrateThemeOverrides(mode);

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
