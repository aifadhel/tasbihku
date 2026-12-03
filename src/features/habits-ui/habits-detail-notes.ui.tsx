import type { VNode } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import type { HabitRepetitionEntry } from '../../shared/state.schema.js';
import { closeHabitDetailModal } from './habits-detail.logic.js';
import type { HabitItem } from './habits-ui.types.js';

export function HabitDetailHeader({ habit }: { habit: HabitItem | undefined }): VNode {
  const actionBtnBase = { width: '48px', height: '48px', minWidth: '48px', background: 'transparent' };
  const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const;
  return (
    <div class="habit-detail-header">
      <div class="habit-detail-header-left">
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t('btn_back')}
          style={{ background: 'transparent', color: 'var(--md-sys-color-on-surface)' }}
          onClick={() => closeHabitDetailModal(false)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-31" />
          </svg>
        </button>
        <div>
          <h3
            class="modal-title"
            id="habit-detail-title"
            style={{ margin: 0, fontSize: '1.1rem', lineHeight: 1.2, fontWeight: 700, ...ellipsis }}
          >
            {habit ? habit.name : t('habit_detail_title')}
          </h3>
          <p
            id="habit-detail-desc"
            class="text-sub body-small"
            style={{ margin: '2px 0 0 0', opacity: 0.7, maxWidth: '280px', ...ellipsis }}
          >
            {habit ? habit.description || t('no_description') : t('habit_detail_desc')}
          </p>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <button
          type="button"
          class="btn btn-icon"
          id="habit-detail-csv-btn"
          style={{ ...actionBtnBase, color: 'var(--md-sys-color-tertiary)' }}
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
          class="btn btn-icon"
          id="habit-detail-edit-btn"
          style={{ ...actionBtnBase, color: 'var(--md-sys-color-primary)' }}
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
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small" style={{ opacity: 0.6 }}>
          {t('habit_streak_saat_ini')}
        </span>
        <span id="habit-detail-streak" class="title-large" style={{ color: '#ff9a56' }}>
          {`${currentStreak}${suffix}`}
        </span>
      </div>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small" style={{ opacity: 0.6 }}>
          {t('habit_streak_terbaik')}
        </span>
        <span id="habit-detail-best-streak" class="title-large" style={{ color: 'var(--md-sys-color-primary)' }}>
          {`${bestStreak}${suffix}`}
        </span>
      </div>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small" style={{ opacity: 0.6 }}>
          {t('habit_total_penyelesaian')}
        </span>
        <span id="habit-detail-completions" class="title-large">
          {completedCount}
        </span>
      </div>
      <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
        <span class="body-small" style={{ opacity: 0.6 }}>
          {t('habit_skor_konsistensi')}
        </span>
        <span id="habit-detail-rate" class="title-large" style={{ color: 'var(--md-sys-color-tertiary)' }}>
          {`${strengthRate}%`}
        </span>
      </div>
    </div>
  );
}

export function HabitDetailNotes({ habit, reps, locale }: HabitDetailNotesProps): VNode {
  const sortedNoteDates = Object.keys(reps)
    .filter((dStr) => Boolean(reps[dStr]?.note?.trim()))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const noteColorStyle: Record<string, string | number> = {
    '--habit-color': habit.color || 'var(--md-sys-color-primary)'
  };

  return (
    <div class="habit-notes-list">
      <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
        {t('habit_log_note')}
      </span>
      {sortedNoteDates.length === 0 ? (
        <div class="text-sub" style={{ fontSize: '0.85rem', opacity: 0.6, padding: '8px 4px' }}>
          {t('habit_log_empty')}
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
