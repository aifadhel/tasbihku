import './tasbih-counter.css';
import './tasbih-stage.css';

import { effect } from '@preact/signals';
import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { DashboardActionDock } from './tasbih-counter.dock.js';
import { promptManualCount, promptTargetLimit } from './tasbih-counter.logic.js';
import { freeMilestoneSeq, freePopSeq, freeTargetDisplay, freeTargetProgress } from './tasbih-counter.store.js';

export function TasbihDashboardView(): JSX.Element {
  const counterRef = useRef<HTMLButtonElement | null>(null);
  void stateSignals.language.value;
  const targetActive = stateSignals.targetLimit.value > 0;
  const count = String(stateSignals.freeCount.value);
  const progress = freeTargetProgress.value;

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

  return (
    <div class="text-center tasbih-dash-shell" data-feature="tasbih-counter" data-part="dashboard">
      <div class="tasbih-dash-stage" data-part="stage">
        <span class="text-sub" id="dashboard-mode-title">
          {t('title_free_count')}
        </span>

        <div id="counting-display-area">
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
          {progress && (
            <div id="free-target-progress" class="tasbih-target-progress">
              <div
                class="tasbih-target-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={progress.target}
                aria-valuenow={progress.inCycle}
                aria-label={t('modal_target_limit_title')}
              >
                <div class="tasbih-target-fill" style={{ width: `${progress.pct}%` }} />
              </div>
              <span id="free-target-progress-meta" class="label-small tasbih-target-meta">
                {progress.cycles > 0
                  ? `${progress.inCycle} / ${progress.target} · ×${progress.cycles}`
                  : `${progress.inCycle} / ${progress.target}`}
              </span>
            </div>
          )}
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
