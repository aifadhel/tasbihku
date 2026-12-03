import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { triggerCelebration } from '../../shared/dom-effects.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { freeMilestoneSeq, freePopSeq, numberModalState } from './tasbih-counter.store.js';

let lastIncrementTime = 0;
const TAP_DEBOUNCE_MS = 60;
let numberInputCallback: ((val: string) => void) | null = null;

export function notifyShowModal(
  title: string,
  message: string,
  onYes: (() => void) | null = null,
  isAlert = false
): Promise<unknown> {
  return dispatch('ui:show-modal', { title, message, onYes, isAlert }).catch(() => {});
}

export function incrementFree(): boolean {
  const now = Date.now();
  if (now - lastIncrementTime < TAP_DEBOUNCE_MS) return false;
  lastIncrementTime = now;

  state.freeCount += 1;
  freePopSeq.value += 1;

  if (state.targetLimit > 0 && state.freeCount % state.targetLimit === 0) {
    triggerCelebration();
    freeMilestoneSeq.value += 1;
  }

  ports.media.triggerMilestoneFeedback(state.freeCount, state.targetLimit);
  saveState();
  dispatch('habits:track-activity').catch(() => {});
  dispatch('ui:update-reset-btn').catch(() => {});
  return true;
}

export function resetFree(): void {
  if (state.freeCount === 0) return;
  void notifyShowModal(t('modal_reset_free_title'), t('modal_reset_free_msg'), () => {
    state.freeCount = 0;
    dispatch('ui:update-reset-btn').catch(() => {});
    saveState();
    ports.media.vibrate(25);
  });
}

export function openNumberInputModal(
  title: string,
  desc: string,
  initialValue: string | number,
  callback: (val: string) => void
): void {
  numberInputCallback = callback;
  numberModalState.value = {
    open: true,
    title,
    desc: desc || '',
    value: String(initialValue)
  };
  registerModalOpen('number-input-modal', closeNumberInputModal);
}

export function closeNumberInputModal(fromPopstate = false): void {
  numberModalState.value = { ...numberModalState.value, open: false };
  registerModalClose('number-input-modal', fromPopstate);
  numberInputCallback = null;
}

export function applyNumberInputModal(explicitValue?: string): void {
  const val = explicitValue !== undefined ? explicitValue : numberModalState.peek().value;
  const cb = numberInputCallback;
  closeNumberInputModal(false);
  if (cb) cb(val);
}

export function promptManualCount(): void {
  openNumberInputModal(t('modal_manual_count_title'), t('modal_manual_count_msg'), state.freeCount, (newVal) => {
    if (newVal !== null && newVal !== '') {
      const parsed = Number.parseInt(newVal, 10);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        state.freeCount = parsed;
        freePopSeq.value += 1;
        saveState();
      } else {
        void notifyShowModal(t('modal_invalid_input_title'), t('modal_invalid_input_msg'), null, true);
      }
    }
  });
}

export function promptTargetLimit(): void {
  openNumberInputModal(t('modal_target_limit_title'), t('modal_target_limit_msg'), state.targetLimit || 0, (newVal) => {
    if (newVal !== null) {
      const parsed = Number.parseInt(newVal, 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        state.targetLimit = parsed;
        saveState();
      } else if (newVal === '' || parsed === 0) {
        state.targetLimit = 0;
        saveState();
      } else {
        void notifyShowModal(t('modal_invalid_input_title'), t('modal_invalid_input_msg'), null, true);
      }
    }
  });
}

export function resetTapDebounceForTest(): void {
  lastIncrementTime = 0;
}
