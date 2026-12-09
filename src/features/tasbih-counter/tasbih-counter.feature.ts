import { registerCommand } from '../../app/command-bus.js';
import { applyTranslations, registerTranslations } from '../../shared/i18n.js';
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
import { mountTasbihDashboard } from './tasbih-counter.ui.js';

export { handleDashboardMainBtn, handleDashboardReset };

export function initFeature(): void {
  registerTranslations(tasbihI18n);
  applyTranslations();
  mountTasbihDashboard();
  mountTasbihModals();

  registerCommand('tasbih:dashboard-main', handleDashboardMainBtn);
  registerCommand('tasbih:dashboard-reset', handleDashboardReset);
  registerCommand('tasbih:double-tap', incrementFree);
  registerCommand('tasbih:increment', incrementFree);
  registerCommand('tasbih:reset', resetFree);
  registerCommand('tasbih:prompt-count', promptManualCount);
  registerCommand('tasbih:prompt-target', promptTargetLimit);
  registerCommand('tasbih:number-close', () => closeNumberInputModal(false));
  registerCommand('tasbih:number-apply', (p) => {
    const obj = typeof p === 'object' && p !== null ? (p as { value?: string }) : null;
    applyNumberInputModal(obj?.value);
  });
}
