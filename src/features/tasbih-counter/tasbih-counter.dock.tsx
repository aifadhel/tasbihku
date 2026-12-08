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

const DASHBOARD_MODES = ['counting', 'stopwatch', 'timer'] as const;
const MODE_TABS = [
  ['counting', '#icon-1', 'mode_counting', 'counting-display-area'],
  ['stopwatch', '#icon-20', 'mode_stopwatch', 'stopwatch-display-area'],
  ['timer', '#icon-36', 'mode_timer', 'timer-display-area']
] as const;

export type DashboardMode = (typeof DASHBOARD_MODES)[number];

function onTabKeyDown(e: KeyboardEvent, mode: DashboardMode): void {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  const cur = Math.max(0, DASHBOARD_MODES.indexOf(mode));
  const nextIdx = step !== 0 ? (cur + step + 3) % 3 : e.key === 'Home' ? 0 : e.key === 'End' ? 2 : -1;
  const next = DASHBOARD_MODES[nextIdx];
  if (!next) return;
  e.preventDefault();
  e.stopPropagation();
  dispatch('settings:switch-dashboard-mode', { arg: next }).catch(console.error);
  (e.currentTarget as HTMLElement).querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus();
}

export function TasbihModeTabs({ mode }: { mode: DashboardMode }): JSX.Element {
  return (
    <div
      class="segmented-fab-container m3-segmented-tabs"
      id="dashboard-mode-switcher"
      role="tablist"
      aria-label={t('mode_switcher_aria')}
      onKeyDown={(e) => onTabKeyDown(e, mode)}
    >
      {MODE_TABS.map(([m, icon, key, controls]) => (
        <button
          key={m}
          type="button"
          class={`segment-btn${mode === m ? ' active' : ''}`}
          id={`tab-${m}`}
          role="tab"
          aria-selected={mode === m ? 'true' : 'false'}
          aria-controls={controls}
          tabIndex={mode === m ? 0 : -1}
          data-mode={m}
          onClick={() => dispatch('settings:switch-dashboard-mode', { arg: m }).catch(console.error)}
        >
          <svg class="segment-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href={icon} />
          </svg>
          <span class="segment-label">{t(key)}</span>
        </button>
      ))}
    </div>
  );
}
