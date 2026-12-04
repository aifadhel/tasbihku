import type { VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { HabitsCalendarView } from './habits-calendar.ui.js';
import { closeHabitDetailModal } from './habits-detail.logic.js';
import { HabitDetailHeader, HabitDetailNotes, HabitDetailStatsGrid } from './habits-detail-notes.ui.js';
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
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useEffect(() => {
    if (activeId) {
      prevFocusRef.current =
        typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
      overlayRef.current?.querySelector<HTMLButtonElement>('button')?.focus?.();
      return;
    }
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, [activeId]);

  useEffect(() => {
    if (!activeId || charts) return;
    let cancelled = false;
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
      .catch(() => {});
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

  return (
    <div
      ref={overlayRef}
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
          <div class="habit-detail-body">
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
                  {charts && <charts.HeatmapChart habit={habit} />}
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
