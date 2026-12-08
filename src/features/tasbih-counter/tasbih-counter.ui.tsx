import './tasbih-counter.css';
import './tasbih-tabs.css';
import './tasbih-timers.css';

import { computed, effect } from '@preact/signals';
import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { DashboardActionDock, type DashboardMode, TasbihModeTabs } from './tasbih-counter.dock.js';
import { promptManualCount, promptTargetLimit } from './tasbih-counter.logic.js';
import {
  freeMilestoneSeq,
  freePopSeq,
  freeTargetDisplay,
  stopwatchDisplay,
  stopwatchRunning,
  timerDisplay,
  timerRunning,
  timerTargetSec
} from './tasbih-counter.store.js';
import { promptCustomTimer, setTimerPreset } from './tasbih-counter.timers.js';

const TIMER_PRESETS = [
  [60, '1m'],
  [300, '5m'],
  [600, '10m'],
  [1800, '30m']
] as const;
const stopwatchLength = computed(() => stopwatchDisplay.value.length);

export function TasbihDashboardView(): JSX.Element {
  const counterRef = useRef<HTMLButtonElement | null>(null);
  void stateSignals.language.value;
  const mode = (stateSignals.dashboardMode.value || 'counting') as DashboardMode;
  const swRun = stopwatchRunning.value;
  const tmRun = timerRunning.value;
  const targetActive = stateSignals.targetLimit.value > 0;
  const activeTimerSec = timerTargetSec.value;
  const count = String(stateSignals.freeCount.value);
  const timer = mode === 'timer' ? timerDisplay.value : '';

  useEffect(() => {
    const trigger = (cls: string): void => {
      const el = counterRef.current;
      if (!el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    };
    const d1 = effect(() => {
      if (freePopSeq.value > 0) trigger('count-pop-animation');
    });
    const d2 = effect(() => {
      if (freeMilestoneSeq.value > 0) trigger('expressive-pop');
    });
    return () => {
      d1();
      d2();
    };
  }, []);

  const modeTitle =
    mode === 'stopwatch' ? t('mode_stopwatch') : mode === 'timer' ? t('mode_timer') : t('title_free_count');

  return (
    <div class="text-center tasbih-dash-shell" data-feature="tasbih-counter" data-part="dashboard">
      <TasbihModeTabs mode={mode} />

      <div class="tasbih-dash-stage" data-part="stage">
        <span class="text-sub" id="dashboard-mode-title">
          {modeTitle}
        </span>

        <div
          id="counting-display-area"
          role="tabpanel"
          aria-labelledby="tab-counting"
          style={{ display: mode === 'counting' ? 'block' : 'none' }}
        >
          <div class="tasbih-count-row">
            <button
              type="button"
              id="free-counter"
              ref={counterRef}
              class="display-large tasbih-count-btn tasbih-readout"
              style={{ '--readout-length': count.length }}
              aria-label={`${t('edit_count')}: ${count}`}
              onClick={() => promptManualCount()}
            >
              {count}
            </button>
          </div>
          <button
            type="button"
            class={`m3-chip-action tasbih-target-btn${targetActive ? ' active' : ''}`}
            onClick={() => promptTargetLimit()}
          >
            {t('target_prefix')}
            <span id="free-target-display" class="title-small">
              {freeTargetDisplay}
            </span>
          </button>
        </div>

        <div
          id="stopwatch-display-area"
          role="tabpanel"
          aria-labelledby="tab-stopwatch"
          style={{ display: mode === 'stopwatch' ? 'block' : 'none' }}
        >
          <div
            id="stopwatch-counter"
            class={`display-medium stopwatch-display tasbih-sw-value tasbih-readout${swRun ? ' timer-running' : ''}`}
            style={{ '--readout-length': mode === 'stopwatch' ? stopwatchLength.value : 1 }}
          >
            {stopwatchDisplay}
          </div>
        </div>

        <div
          id="timer-display-area"
          role="tabpanel"
          aria-labelledby="tab-timer"
          style={{ display: mode === 'timer' ? 'block' : 'none' }}
        >
          <button
            type="button"
            id="timer-counter"
            class={`display-medium timer-display tasbih-timer-btn tasbih-readout${tmRun ? ' timer-running' : ''}`}
            style={{ '--readout-length': timer.length }}
            disabled={tmRun}
            aria-disabled={tmRun ? 'true' : 'false'}
            aria-label={`${t('tap_to_change_time')}: ${timer}`}
            onClick={() => promptCustomTimer()}
          >
            {timer}
          </button>
          <div id="timer-setup-area" class="tasbih-timer-setup" style={{ display: tmRun ? 'none' : 'block' }}>
            <div class="preset-buttons">
              {TIMER_PRESETS.map(([sec, label]) => (
                <button
                  key={sec}
                  type="button"
                  class={`m3-chip-action tasbih-preset-chip${activeTimerSec === sec ? ' active' : ''}`}
                  aria-pressed={activeTimerSec === sec ? 'true' : 'false'}
                  onClick={() => setTimerPreset(sec)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div class="body-small tasbih-timer-hint">{t('timer_hint')}</div>
          </div>
        </div>
      </div>

      <DashboardActionDock />
    </div>
  );
}

let slotRegistered = false;
export function mountTasbihDashboard(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('dashboard-tasbih', () => <TasbihDashboardView />, 10);
}
