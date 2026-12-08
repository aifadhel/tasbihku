import type { VNode } from 'preact';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { activeHabitFilter, celebrateHeartbeat, renderTick, stackingToasts } from './habits-ui.store.js';
import { getHabitsCore } from './habits-ui.types.js';

export function HabitTodayProgressCard({
  completedToday,
  totalHabits
}: {
  completedToday: number;
  totalHabits: number;
}): VNode {
  const pct = totalHabits > 0 ? (completedToday / totalHabits) * 100 : 0;
  return (
    <div
      class={`card mt-2${celebrateHeartbeat.value ? ' celebrate-heartbeat' : ''}`}
      style={{ padding: '16px', marginBottom: '16px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span class="label-large">{t('habit_today_progress')}</span>
        <span id="habit-today-progress-ratio" class="label-medium" style={{ color: 'var(--md-sys-color-primary)' }}>
          {`${completedToday} / ${totalHabits}`}
        </span>
      </div>
      <div
        class="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={Math.max(1, totalHabits)}
        aria-valuenow={completedToday}
        aria-label={t('habit_today_progress')}
        style={{ margin: '8px 0 0 0', height: '8px' }}
      >
        <div id="habit-today-progress-bar" class="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function HabitFilterBar({ tags }: { tags: string[] }): VNode | null {
  if (tags.length === 0) return null;
  const filterTag = activeHabitFilter.value;
  return (
    <div id="habit-filter-container" class="habit-filter-bar">
      <button
        type="button"
        class={`habit-filter-chip${filterTag === null ? ' active' : ''}`}
        onClick={() => {
          activeHabitFilter.value = null;
        }}
      >
        {t('filter_all')}
      </button>
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          class={`habit-filter-chip${filterTag === tag ? ' active' : ''}`}
          onClick={() => {
            activeHabitFilter.value = tag;
          }}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}

export function StreakBadgeView(): VNode {
  void stateSignals.language.value;
  void stateSignals.activityLog.value;
  void renderTick.value;
  const core = getHabitsCore();
  const streak = core ? core.calculateStreak() : 0;

  return (
    <div id="streak-badge" class="streak-badge streak-chip" style={{ display: streak > 0 ? 'flex' : 'none' }}>
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        style={{ verticalAlign: 'middle', marginRight: '4px' }}
      >
        <use href="#icon-4" />
      </svg>
      <span id="streak-count">{streak}</span>
      {'\u00A0'}
      <span>{t('days')}</span>
    </div>
  );
}

export function StackingToastsView(): VNode {
  void stateSignals.language.value;
  const items = stackingToasts.value;
  return (
    <>
      {items.map((item) => (
        <div
          key={item.id}
          class={`stacking-toast${item.fading ? ' fade-out' : ''}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <div class="stacking-toast-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
          </div>
          <div class="stacking-toast-content">
            <h4 class="stacking-toast-title">{t('toast_stacking_title')}</h4>
            <p class="stacking-toast-body">{t('notif_habit_auto_done', { name: item.habitName })}</p>
          </div>
        </div>
      ))}
    </>
  );
}
