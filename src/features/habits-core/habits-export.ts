import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import type { HabitRepetitionEntry } from '../../shared/state.schema.js';
import { state } from '../../shared/store.js';
import { getHabitCompletionStatus, type HabitLike } from './habits-dates.js';

export function generateHabitCSVData(
  habit: HabitLike,
  reps?: Record<string, Partial<HabitRepetitionEntry>> | null
): string {
  const safeReps = reps ?? {};
  const keys = Object.keys(safeReps);
  const sortedDates = [...keys].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  let csvContent = 'Tanggal,Status,Nilai,Catatan\n';
  if (sortedDates.length === 0) {
    csvContent += `${t('modal_empty_title')},,,\n`;
  } else {
    for (const dateStr of sortedDates) {
      const entry = safeReps[dateStr];
      const { completed, partial, skipped } = getHabitCompletionStatus(habit, entry);
      let statusText = t('status_not_completed');
      if (completed) statusText = t('status_completed');
      else if (skipped) statusText = t('status_skipped');
      else if (partial) statusText = t('status_partial');
      const val = entry?.value !== undefined ? entry.value : 0;
      const note = entry?.note ? entry.note.replace(/"/g, '""') : '';
      csvContent += `${dateStr},${statusText},${val},"${note}"\n`;
    }
  }
  return csvContent;
}

export function exportHabitCSV(habitId: string): void {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit || typeof document === 'undefined') return;
  const reps = state.habitRepetitions[habitId] ?? {};
  const csvContent = generateHabitCSVData(habit, reps);

  try {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const safeName = (habit.name ?? 'habit').toLowerCase().replace(/[^a-z0-9]/g, '_');
    link.setAttribute('download', `riwayat_kebiasaan_${safeName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    ports.media.vibrate(15);
  } catch (e) {
    console.error('CSV Export failed', e);
    dispatch('ui:show-modal', {
      title: t('modal_export_failed_title'),
      message: t('modal_export_failed_msg'),
      isAlert: true
    }).catch(() => {});
  }
}
