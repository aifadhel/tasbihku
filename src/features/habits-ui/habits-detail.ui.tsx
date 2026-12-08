import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { HabitsCalendarView } from './habits-calendar.ui.js';
import { closeHabitDetailModal } from './habits-detail.logic.js';
import { HabitDetailHeader, HabitDetailNotes, HabitDetailStatsGrid } from './habits-detail-notes.ui.js';
import { getHabitMoveTargets, moveHabit } from './habits-list.logic.js';
import { habitDetailId, habitDetailRefreshTick } from './habits-ui.store.js';
import { getHabitReps, getHabitsCore, type HabitItem } from './habits-ui.types.js';
import './habits-charts.css';
import './habits-detail.css';

interface LoadedCharts {
  HeatmapChart: (props: { habit: HabitItem }) => VNode | null;
  DayOfWeekChart: (props: { habit: HabitItem }) => VNode | null;
  FrequencyChart: (props: { habit: HabitItem }) => VNode | null;
  ScoreTrendChart: (props: { habit: HabitItem; tick: number }) => VNode;
}

export function HabitDetailModalView(): VNode {
  const lang = stateSignals.language.value;
  const activeId = habitDetailId.value;
  const tick = habitDetailRefreshTick.value;
  void stateSignals.habitRepetitions.value;

  const [charts, setCharts] = useState<LoadedCharts | null>(null);
  const [chartsError, setChartsError] = useState(false);

  useEffect(() => {
    if (!activeId || charts) return;
    let cancelled = false;
    setChartsError(false);
    Promise.all([import('./habits-charts-heatmap.js'), import('./habits-charts-trends.js')])
      .then(([hm, tr]) => {
        if (!cancelled) {
          setCharts({
            HeatmapChart: hm.HeatmapChart,
            DayOfWeekChart: hm.DayOfWeekChart,
            FrequencyChart: tr.FrequencyChart,
            ScoreTrendChart: tr.ScoreTrendChart
          });
        }
      })
      .catch(() => {
        if (!cancelled) setChartsError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId, charts]);

  const core = getHabitsCore();
  const habit = activeId
    ? ((stateSignals.habits.value || []).find((h) => h.id === activeId) as HabitItem | undefined)
    : undefined;

  const streaks = habit && core ? core.getHabitStreaks(habit.id) : { current: 0, best: 0 };
  const suffix = habit?.scheduleType === 'weekly' ? t('suffix_weeks') : t('suffix_days');
  const reps = habit ? getHabitReps(habit.id) : {};
  const completedCount =
    habit && core
      ? Object.keys(reps).filter((d) => core.isHabitCompletedOn(habit.id, d)).length + (habit.historicalCount || 0)
      : 0;
  const strengthRate = habit && core ? core.calculateHabitStrength(habit) : 0;
  const locale = lang === 'en' ? 'en-US' : 'id-ID';
  const reorder = habit ? getHabitMoveTargets(habit.id) : null;

  return (
    <div
      id="habit-detail-modal"
      class={`habit-detail-overlay${habit ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeHabitDetailModal(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeHabitDetailModal(false);
        }
      }}
    >
      <div class="habit-detail-container">
        <HabitDetailHeader habit={habit} />

        {habit && (
          <div key={habit.id} class="habit-detail-body">
            <h2 id="habit-detail-title" class="title-large">
              {habit.name}
            </h2>
            <p id="habit-detail-desc" class="body-medium text-sub">
              {habit.description || t('no_description')}
            </p>
            {reorder && (reorder.up || reorder.down) && (
              <details class="habit-detail-reorder">
                <summary>{t('habit_drag_aria')}</summary>
                <p class="body-medium text-sub" role="status">
                  {t('habit_order_position', { position: reorder.position, total: reorder.total })}
                </p>
                <div class="habit-detail-reorder-actions">
                  <button
                    type="button"
                    class="btn btn-tonal"
                    disabled={!reorder.up}
                    aria-disabled={!reorder.up}
                    onClick={() => moveHabit(habit.id, 'up')}
                  >
                    {t('habit_move_up')}
                  </button>
                  <button
                    type="button"
                    class="btn btn-tonal"
                    disabled={!reorder.down}
                    aria-disabled={!reorder.down}
                    onClick={() => moveHabit(habit.id, 'down')}
                  >
                    {t('habit_move_down')}
                  </button>
                </div>
              </details>
            )}
            <div class="habit-detail-grid">
              <div>
                <HabitDetailStatsGrid
                  currentStreak={streaks.current}
                  bestStreak={streaks.best}
                  suffix={suffix}
                  completedCount={completedCount}
                  strengthRate={strengthRate}
                />

                <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
                  {t('habit_kalender_penyelesaian')}
                </span>
                <HabitsCalendarView habit={habit} />
                <HabitDetailNotes habit={habit} reps={reps} locale={locale} />
              </div>

              <div>
                <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
                  {t('habit_riwayat_90_hari')}
                </span>
                <div id="habit-detail-heatmap" class="habit-chart-container" style={{ marginBottom: '20px' }}>
                  {charts ? (
                    <charts.HeatmapChart habit={habit} />
                  ) : (
                    <div class="habit-chart-empty" role={chartsError ? 'alert' : 'status'}>
                      {chartsError ? t('habit_chart_not_enough_data') : t('habit_chart_loading')}
                    </div>
                  )}
                </div>
                <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
                  {t('habit_frekuensi_mingguan_chart')}
                </span>
                <div id="habit-detail-frequency-chart" class="habit-chart-container" style={{ marginBottom: '20px' }}>
                  {charts && <charts.FrequencyChart habit={habit} />}
                </div>
                <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
                  {t('habit_distribusi_hari')}
                </span>
                <div id="habit-detail-dow-chart" class="habit-chart-container" style={{ marginBottom: '20px' }}>
                  {charts && <charts.DayOfWeekChart habit={habit} />}
                </div>
                <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
                  {t('habit_tren_konsistensi')}
                </span>
                <div
                  id="habit-detail-score-trend-container"
                  class="habit-chart-container"
                  style={{ marginBottom: '24px' }}
                >
                  {charts && <charts.ScoreTrendChart habit={habit} tick={tick} />}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
