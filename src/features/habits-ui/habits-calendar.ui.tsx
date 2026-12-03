import type { VNode } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { navigateCalendarMonth } from './habits-detail.logic.js';
import { calendarMonth, calendarYear } from './habits-ui.store.js';
import { getHabitReps, getHabitsCore, type HabitItem } from './habits-ui.types.js';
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
  const habitColor = habit.color || 'var(--md-sys-color-primary)';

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

  return (
    <div
      class="calendar-picker-wrapper"
      style={{
        marginBottom: '20px',
        background: 'var(--md-sys-color-surface-container)',
        padding: '12px',
        borderRadius: 'var(--shape-corner-md)'
      }}
    >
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

      <div
        class="calendar-picker-days-header"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          textAlign: 'center',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          opacity: 0.6,
          marginBottom: '8px'
        }}
      >
        {dayHeaders.map((k) => (
          <div key={k}>{t(k)}</div>
        ))}
      </div>

      <div
        id="calendar-picker-grid"
        class="calendar-picker-grid"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', textAlign: 'center' }}
      >
        {cells.map((c) => {
          const isFuture = c.dStr > todayStr;
          if (isFuture) {
            return (
              <div
                key={c.dStr}
                class={`calendar-picker-cell${c.isOtherMonth ? ' other-month' : ''} future-day`}
                aria-hidden="true"
              />
            );
          }

          const { completed, partial, skipped } = core.getHabitCompletionStatus(habit, reps[c.dStr]);
          const scheduled = core.isHabitScheduledOnDate(habit, c.dStr);
          let cls = `calendar-picker-cell${c.isOtherMonth ? ' other-month' : ''}`;
          if (completed) cls += ' completed';
          else if (partial) cls += ' partial';
          else if (skipped) cls += ' skipped';
          else if (!scheduled) cls += ' not-scheduled';
          if (c.isToday) cls += ' today';

          const [cYr, cMo] = c.dStr.split('-').map(Number);
          const monthName = new Date(cYr ?? yr, (cMo ?? 1) - 1).toLocaleDateString(locale, { month: 'long' });
          const statusLbl = completed
            ? t('status_completed')
            : partial
              ? t('status_partial')
              : t('status_not_completed');
          const ariaLabel = `${c.dayNum} ${monthName} ${cYr}, ${statusLbl}${c.isToday ? ` (${t('status_today')})` : ''}${!scheduled ? ` (${t('status_not_scheduled')})` : ''}`;
          const cellStyle: Record<string, string | number> = { '--habit-color': habitColor };
          const openLog = (): void => {
            dispatch('habits:open-log', { habitId: habit.id, dateStr: c.dStr }).catch(() => {});
          };

          return (
            <button
              key={c.dStr}
              type="button"
              class={cls}
              style={{ ...cellStyle, border: 'none', font: 'inherit' }}
              aria-label={ariaLabel}
              onClick={openLog}
            >
              {skipped ? '-' : c.dayNum}
            </button>
          );
        })}
      </div>
    </div>
  );
}
