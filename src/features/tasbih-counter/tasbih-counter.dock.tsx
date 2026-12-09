import './tasbih-dashboard.css';

import type { JSX } from 'preact';
import { useMemo } from 'preact/hooks';
import { dispatch } from '../../app/command-bus.js';
import { createPrecisionTapHandler } from '../../app/tap-precision.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { incrementFree, resetFree } from './tasbih-counter.logic.js';
import { dashboardResetEnabled } from './tasbih-counter.store.js';

export function handleDashboardMainBtn(): void {
  dispatch('habits:track-activity').catch(() => {});
  incrementFree();
}

export function handleDashboardReset(): void {
  dispatch('habits:track-activity').catch(() => {});
  resetFree();
}

function DashboardResetButton(): JSX.Element {
  void stateSignals.language.value;
  const enabled = dashboardResetEnabled.value;
  const label = t('modal_reset_free_title');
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

export function DashboardActionDock(): JSX.Element {
  void stateSignals.language.value;
  const mainLabel = t('btn_tap');
  const tapHandlers = useMemo(() => createPrecisionTapHandler(handleDashboardMainBtn), []);

  return (
    <div class="fab-container fab-action-dock">
      <DashboardResetButton />
      <button
        type="button"
        class="btn fab-large m3-fab-large"
        id="dashboard-main-btn"
        aria-label={mainLabel}
        {...tapHandlers}
      >
        <span id="dashboard-main-emoji" class="tasbih-main-emoji" aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-8" />
          </svg>
        </span>
        <span id="dashboard-main-label" class="tasbih-main-label">
          {mainLabel}
        </span>
      </button>
      <div class="fab-dock-balance-anchor" aria-hidden="true" />
    </div>
  );
}
