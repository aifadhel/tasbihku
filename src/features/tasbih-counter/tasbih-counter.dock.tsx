import './tasbih-dashboard.css';

import type { JSX } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { incrementFree, resetFree } from './tasbih-counter.logic.js';
import { resetStopwatch, toggleStopwatch } from './tasbih-counter.stopwatch.js';
import {
  dashboardResetEnabled,
  dashboardResetLabelKey,
  stopwatchRunning,
  timerRunning
} from './tasbih-counter.store.js';
import { resetTimer, toggleTimer } from './tasbih-counter.timers.js';

export function handleDashboardMainBtn(): void {
  dispatch('habits:track-activity').catch(() => {});
  const mode = stateSignals.dashboardMode.value || 'counting';
  if (mode === 'counting') incrementFree();
  else if (mode === 'stopwatch') toggleStopwatch();
  else if (mode === 'timer') toggleTimer();
}

export function handleDashboardReset(): void {
  dispatch('habits:track-activity').catch(() => {});
  const mode = stateSignals.dashboardMode.value || 'counting';
  if (mode === 'counting') resetFree();
  else if (mode === 'stopwatch') resetStopwatch();
  else if (mode === 'timer') resetTimer();
}

function DashboardResetButton(): JSX.Element {
  void stateSignals.language.value;
  const enabled = dashboardResetEnabled.value;
  const label = t(dashboardResetLabelKey.value);
  return (
    <button
      type="button"
      class={`btn btn-reset-tonal${enabled ? '' : ' is-disabled'}`}
      id="dashboard-reset-btn"
      aria-label={label}
      title={label}
      aria-disabled={enabled ? 'false' : 'true'}
      disabled={!enabled}
      onClick={() => handleDashboardReset()}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <use href="#icon-18" />
      </svg>
    </button>
  );
}

function MainActionIcon({ mode, running }: { mode: string; running: boolean }): JSX.Element {
  if (mode === 'counting') {
    return (
      <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <use href="#icon-8" />
      </svg>
    );
  }
  if (running) {
    return (
      <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="6" y="4" width="4" height="16" rx="1" />
        <rect x="14" y="4" width="4" height="16" rx="1" />
      </svg>
    );
  }
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <use href="#icon-22" />
    </svg>
  );
}

export function DashboardActionDock(): JSX.Element {
  void stateSignals.language.value;
  const mode = stateSignals.dashboardMode.value || 'counting';
  const isRunning = mode === 'stopwatch' ? stopwatchRunning.value : mode === 'timer' ? timerRunning.value : false;
  const mainLabel = mode === 'counting' ? t('btn_tap') : t(isRunning ? 'label_pause' : 'label_start');

  return (
    <div class="fab-container fab-action-dock">
      <DashboardResetButton />
      <button
        type="button"
        class={`btn fab-large m3-fab-large${isRunning ? ' is-paused' : ''}`}
        id="dashboard-main-btn"
        style={{ background: isRunning ? 'var(--md-sys-color-error)' : 'var(--md-sys-color-primary)' }}
        aria-label={mainLabel}
        onClick={() => handleDashboardMainBtn()}
      >
        <span id="dashboard-main-emoji" class="tasbih-main-emoji" aria-hidden="true">
          <MainActionIcon mode={mode} running={isRunning} />
        </span>
        <span id="dashboard-main-label" class="tasbih-main-label">
          {mainLabel}
        </span>
      </button>
      <div class="fab-dock-balance-anchor" aria-hidden="true" />
    </div>
  );
}
