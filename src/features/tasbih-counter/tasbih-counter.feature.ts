import { registerCommand } from '../../app/command-bus.js';
import { applyTranslations, registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { handleDashboardMainBtn, handleDashboardReset } from './tasbih-counter.dock.js';
import tasbihI18n from './tasbih-counter.i18n.json';
import {
  applyNumberInputModal,
  closeNumberInputModal,
  incrementFree,
  promptManualCount,
  promptTargetLimit,
  resetFree
} from './tasbih-counter.logic.js';
import { mountTasbihModals } from './tasbih-counter.modals.js';
import { resetStopwatch, stopStopwatch, toggleStopwatch, updateStopwatchUI } from './tasbih-counter.stopwatch.js';
import { syncTasbihSignalsFromState } from './tasbih-counter.store.js';
import {
  applyTimeInputModal,
  closeTimeInputModal,
  promptCustomTimer,
  resetTimer,
  setTimerPreset,
  stopTimer,
  toggleTimer,
  updateTimerUI
} from './tasbih-counter.timers.js';
import { mountTasbihDashboard } from './tasbih-counter.ui.js';

export { handleDashboardMainBtn, handleDashboardReset };

export function initFeature(): void {
  registerTranslations(tasbihI18n);
  applyTranslations();
  syncTasbihSignalsFromState();
  mountTasbihDashboard();
  mountTasbihModals();

  registerCommand('tasbih:dashboard-main', handleDashboardMainBtn);
  registerCommand('tasbih:dashboard-reset', handleDashboardReset);
  registerCommand('tasbih:double-tap', () => {
    if (state.dashboardMode === 'counting') incrementFree();
  });
  registerCommand('tasbih:increment', incrementFree);
  registerCommand('tasbih:reset', resetFree);
  registerCommand('tasbih:prompt-count', promptManualCount);
  registerCommand('tasbih:prompt-target', promptTargetLimit);
  registerCommand('tasbih:number-close', () => closeNumberInputModal(false));
  registerCommand('tasbih:number-apply', (p) => {
    const obj = typeof p === 'object' && p !== null ? (p as { value?: string }) : null;
    applyNumberInputModal(obj?.value);
  });
  registerCommand('tasbih:stopwatch-toggle', toggleStopwatch);
  registerCommand('tasbih:stopwatch-stop', stopStopwatch);
  registerCommand('tasbih:stopwatch-reset', resetStopwatch);
  registerCommand('tasbih:stopwatch-ui', updateStopwatchUI);
  registerCommand('tasbih:timer-toggle', toggleTimer);
  registerCommand('tasbih:timer-stop', stopTimer);
  registerCommand('tasbih:timer-reset', resetTimer);
  registerCommand('tasbih:timer-ui', updateTimerUI);
  registerCommand('tasbih:timer-preset', (p) => {
    const obj = typeof p === 'object' && p !== null ? (p as { arg?: string | number }) : null;
    setTimerPreset(Number(obj?.arg ?? p));
  });
  registerCommand('tasbih:prompt-timer', promptCustomTimer);
  registerCommand('tasbih:timer-modal-close', () => closeTimeInputModal(false));
  registerCommand('tasbih:timer-modal-apply', (p) => {
    const obj = typeof p === 'object' && p !== null ? (p as { minutes?: string; seconds?: string }) : null;
    applyTimeInputModal(obj?.minutes, obj?.seconds);
  });
}
