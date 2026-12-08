import type { VNode } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { navigateCalendarMonth } from './habits-detail.logic.js';
import { calendarMonth, calendarYear } from './habits-ui.store.js';
import { getHabitReps, getHabitsCore, type HabitItem, safeHabitColor } from './habits-ui.types.js';
import './habits-calendar.css';

interface CalendarCellData {
  dayNum: number;
  dStr: string;
  isOtherMonth: boolean;
  isToday: boolean;
}

const fmtDate = (y: number, m: number, d: number): string =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export function HabitsCalendarView({ habit }: { habit: HabitItem }): VNode | null {
  const core = getHabitsCore();
  if (!core) return null;

  const locale = stateSignals.language.value === 'en' ? 'en-US' : 'id-ID';
  const yr = calendarYear.value;
  const mo = calendarMonth.value;
  const headerLabel = new Date(yr, mo, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });

  const firstDayIndex = new Date(yr, mo, 1).getDay();
  const numDays = new Date(yr, mo + 1, 0).getDate();
  const prevNumDays = new Date(yr, mo, 0).getDate();
  const todayStr = core.getLocalDateString(new Date());
  const reps = getHabitReps(habit.id);
  const habitColor = safeHabitColor(habit.color);

  const cells: CalendarCellData[] = [];
  let prevM = mo - 1;
  let prevY = yr;
  if (prevM < 0) {
    prevM = 11;
    prevY -= 1;
  }
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dNum = prevNumDays - i;
    cells.push({ dayNum: dNum, dStr: fmtDate(prevY, prevM, dNum), isOtherMonth: true, isToday: false });
  }
  for (let i = 1; i <= numDays; i++) {
    const dStr = fmtDate(yr, mo, i);
    cells.push({ dayNum: i, dStr, isOtherMonth: false, isToday: dStr === todayStr });
  }
  const padCells = 42 - cells.length;
  let nextM = mo + 1;
  let nextY = yr;
  if (nextM > 11) {
    nextM = 0;
    nextY += 1;
  }
  for (let i = 1; i <= padCells; i++) {
    cells.push({ dayNum: i, dStr: fmtDate(nextY, nextM, i), isOtherMonth: true, isToday: false });
  }

  const dayHeaders = ['day_sun', 'day_mon', 'day_tue', 'day_wed', 'day_thu', 'day_fri', 'day_sat'];
  const cellStyle: Record<string, string | number> = { '--habit-color': habitColor };
  const rows = cells.map((cell) => {
    const { dayNum, dStr, isToday, isOtherMonth } = cell;
    const scheduled = core.isHabitScheduledOnDate(habit, dStr);
    const { completed, partial, skipped } = core.getHabitCompletionStatus(habit, reps[dStr]);
    const completion = completed ? 'completed' : partial ? 'partial' : skipped ? 'skipped' : 'not_completed';
    const stateClass = completion !== 'not_completed' ? ` ${completion}` : scheduled ? '' : ' not-scheduled';
    const status = t(`status_${completion}`);
    const [year = yr, month = mo + 1] = dStr.split('-').map(Number);
    const date = new Date(year, month - 1, dayNum).toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    return {
      ...cell,
      isFuture: dStr > todayStr,
      label: `${date}, ${status}${isToday ? ` (${t('status_today')})` : ''}${!scheduled ? ` (${t('status_not_scheduled')})` : ''}`,
      className: `calendar-picker-cell${isOtherMonth ? ' other-month' : ''}${stateClass}${isToday ? ' today' : ''}`,
      text: skipped ? '-' : dayNum
    };
  });

  function openLog(dateStr: string): void {
    dispatch('habits:open-log', { habitId: habit.id, dateStr }).catch(() => {});
  }

  return (
    <div class="calendar-picker-wrapper">
      <div
        class="calendar-picker-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}
      >
        <button
          type="button"
          class="btn calendar-nav-btn"
          aria-label={t('btn_prev_month')}
          onClick={() => navigateCalendarMonth(-1)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-32" />
          </svg>
        </button>
        <span id="calendar-picker-month-year" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
          {headerLabel}
        </span>
        <button
          type="button"
          class="btn calendar-nav-btn"
          aria-label={t('btn_next_month')}
          onClick={() => navigateCalendarMonth(1)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-33" />
          </svg>
        </button>
      </div>

      <select
        class="calendar-compact-picker"
        aria-label={t('habit_calendar_choose_date')}
        value=""
        onChange={(event) => {
          const dateStr = event.currentTarget.value;
          event.currentTarget.value = '';
          if (dateStr) openLog(dateStr);
        }}
      >
        <option value="" disabled>
          {t('habit_calendar_choose_date')}
        </option>
        {rows
          .filter((row) => !row.isFuture && !row.isOtherMonth)
          .map((row) => (
            <option key={row.dStr} value={row.dStr}>
              {row.label}
            </option>
          ))}
      </select>

      <div
        class="calendar-picker-days-header"
        style={{
          gridTemplateColumns: 'repeat(7, 1fr)',
          textAlign: 'center',
          fontSize: '0.78rem',
          fontWeight: 700,
          color: 'var(--md-sys-color-on-surface-variant)',
          marginBottom: '8px'
        }}
      >
        {dayHeaders.map((k) => (
          <div key={k}>{t(k)}</div>
        ))}
      </div>

      <div id="calendar-picker-grid" class="calendar-picker-grid">
        {rows.map((row) =>
          row.isFuture ? (
            <div key={row.dStr} class="calendar-picker-cell future-day" aria-hidden="true" />
          ) : (
            <button
              key={row.dStr}
              type="button"
              class={row.className}
              style={cellStyle}
              aria-label={row.label}
              onClick={() => openLog(row.dStr)}
            >
              {row.text}
            </button>
          )
        )}
      </div>
    </div>
  );
}
