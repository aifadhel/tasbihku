import type { VNode } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import type { HabitRepetitionEntry } from '../../shared/state.schema.js';
import { closeHabitDetailModal } from './habits-detail.logic.js';
import { getHabitsCore, type HabitItem, safeHabitColor } from './habits-ui.types.js';

export function HabitDetailHeader({ habit }: { habit: HabitItem | undefined }): VNode {
  return (
    <div class="habit-detail-header">
      <button
        type="button"
        class="btn btn-icon btn-icon--plain"
        aria-label={t('btn_back')}
        style={{ color: 'var(--md-sys-color-on-surface)' }}
        onClick={() => closeHabitDetailModal(false)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <use href="#icon-31" />
        </svg>
      </button>
      <div class="habit-detail-header-actions">
        <button
          type="button"
          class="btn btn-icon btn-icon--plain"
          id="habit-detail-csv-btn"
          style={{ color: 'var(--md-sys-color-tertiary)' }}
          aria-label={t('habit_export_csv_aria')}
          onClick={() => {
            if (habit) dispatch('habits:export-csv', { habitId: habit.id }).catch(() => {});
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-13" />
          </svg>
        </button>
        <button
          type="button"
          class="btn btn-icon btn-icon--plain"
          id="habit-detail-edit-btn"
          style={{ color: 'var(--md-sys-color-primary)' }}
          aria-label={t('habit_edit_aria')}
          onClick={() => {
            if (!habit) return;
            closeHabitDetailModal(false, { swap: true });
            dispatch('habits:open-modal', { mode: 'edit', habitId: habit.id }).catch(() => {});
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-11" />
          </svg>
        </button>
      </div>
    </div>
  );
}

interface HabitDetailNotesProps {
  habit: HabitItem;
  reps: Record<string, HabitRepetitionEntry>;
  locale: string;
}

export interface HabitDetailStatsProps {
  currentStreak: number;
  bestStreak: number;
  suffix: string;
  completedCount: number;
  strengthRate: number;
}

export function HabitDetailStatsGrid({
  currentStreak,
  bestStreak,
  suffix,
  completedCount,
  strengthRate
}: HabitDetailStatsProps): VNode {
  return (
    <div class="habit-detail-stats">
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small habit-stat-label">{t('habit_streak_saat_ini')}</span>
        <span id="habit-detail-streak" class="title-large habit-streak-value">
          {`${currentStreak}${suffix}`}
        </span>
      </div>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small habit-stat-label">{t('habit_streak_terbaik')}</span>
        <span id="habit-detail-best-streak" class="title-large" style={{ color: 'var(--md-sys-color-primary)' }}>
          {`${bestStreak}${suffix}`}
        </span>
      </div>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small habit-stat-label">{t('habit_total_penyelesaian')}</span>
        <span id="habit-detail-completions" class="title-large">
          {completedCount}
        </span>
      </div>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small habit-stat-label">{t('habit_skor_konsistensi')}</span>
        <span id="habit-detail-rate" class="title-large" style={{ color: 'var(--md-sys-color-tertiary)' }}>
          {`${strengthRate}%`}
        </span>
      </div>
    </div>
  );
}

export function HabitDetailNotes({ habit, reps, locale }: HabitDetailNotesProps): VNode {
  const core = getHabitsCore();
  const todayStr = core ? core.getLocalDateString() : new Date().toISOString().slice(0, 10);
  const sortedNoteDates = Object.keys(reps)
    .filter((dStr) => Boolean(reps[dStr]?.note?.trim()))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const noteColorStyle: Record<string, string | number> = {
    '--habit-color': safeHabitColor(habit.color)
  };

  return (
    <div class="habit-notes-list">
      <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
        {t('habit_log_note')}
      </span>
      {sortedNoteDates.length === 0 ? (
        <div
          class="text-sub"
          style={{
            fontSize: '0.85rem',
            color: 'var(--md-sys-color-on-surface-variant)',
            padding: '8px 4px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '10px'
          }}
        >
          <span>{t('habit_log_empty')}</span>
          <button
            type="button"
            class="btn btn-tonal"
            onClick={() => dispatch('habits:open-log', { habitId: habit.id, dateStr: todayStr }).catch(() => {})}
          >
            {t('habit_quick_log')}
          </button>
        </div>
      ) : (
        sortedNoteDates.map((dStr) => {
          const entry = reps[dStr];
          if (!entry) return null;
          const [yr, mo, dy] = dStr.split('-').map(Number);
          const dateFmt = new Date(yr ?? 2026, (mo ?? 1) - 1, dy ?? 1).toLocaleDateString(locale, {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          });
          const valTxt = habit.isNumerical
            ? ` (${entry.value || 0} / ${habit.targetValue || 100} ${habit.targetUnit || 'kali'})`
            : '';
          return (
            <div key={dStr} class="habit-note-item" style={noteColorStyle}>
              <div class="habit-note-date">{`${dateFmt}${valTxt}`}</div>
              <div class="habit-note-content">{entry.note}</div>
            </div>
          );
        })
      )}
    </div>
  );
}
