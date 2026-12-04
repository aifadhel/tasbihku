import type { VNode } from 'preact';
import { useRef } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { openHabitDetailModal } from './habits-detail.logic.js';
import { startTouchDrag } from './habits-drag.js';
import { launchLinkedDzikir, toggleHabitDay } from './habits-list.logic.js';
import { openHabitLogModal } from './habits-log-modal.logic.js';
import { getHabitReps, getHabitsCore, type HabitItem, type RecentDateItem } from './habits-ui.types.js';

interface HabitCardProps {
  habit: HabitItem;
  recentDates: RecentDateItem[];
  todayStr: string;
}

export function HabitCard({ habit, recentDates, todayStr }: HabitCardProps): VNode | null {
  const core = getHabitsCore();
  const cardRef = useRef<HTMLLIElement>(null);
  const clickTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  if (!core) return null;

  const reps = getHabitReps(habit.id);
  const habitColor = habit.color || 'var(--md-sys-color-primary)';

  let targetText = '';
  let suffix = t('suffix_days');
  if (habit.scheduleType === 'weekly') {
    targetText = ` • ${habit.weeklyTarget}${t('target_weekly')}`;
    suffix = t('suffix_weeks');
  } else if (habit.scheduleType === 'interval') {
    targetText = ` • ${t('target_interval', { days: habit.intervalDays || 2 })}`;
  }
  const todayVal = reps[todayStr]?.value || 0;

  return (
    <li
      ref={cardRef}
      class="habit-card"
      style={{ listStyle: 'none' }}
      data-id={habit.id}
      draggable
      onDragStart={(e) => {
        cardRef.current?.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/plain', habit.id);
          e.dataTransfer.effectAllowed = 'move';
        }
      }}
      onDragEnd={() => cardRef.current?.classList.remove('dragging')}
    >
      <div class="habit-info">
        <div
          style={{ cursor: 'grab', display: 'flex', alignItems: 'center', padding: '8px 4px', marginRight: '4px' }}
          onTouchStart={(e) => {
            if (cardRef.current) startTouchDrag(e, cardRef.current, habit.id);
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            style={{
              verticalAlign: 'middle',
              color: 'var(--md-sys-color-on-surface-variant)',
              cursor: 'grab',
              padding: '2px'
            }}
          >
            <path d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
          </svg>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexGrow: 1, overflow: 'hidden' }}>
          <div class="habit-color-indicator" style={{ backgroundColor: habitColor }} />
          <div class="habit-details">
            <button
              type="button"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                width: '100%',
                background: 'transparent',
                border: 'none',
                padding: 0,
                font: 'inherit',
                color: 'inherit',
                textAlign: 'left',
                cursor: 'pointer'
              }}
              onClick={() => openHabitDetailModal(habit.id)}
            >
              <span class="habit-title">{habit.name}</span>
              <span class="habit-desc">{habit.description || t('no_description')}</span>
              <span class="habit-streak">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <use href="#icon-4" />
                </svg>
                <span>{`${habit.currentStreak ?? 0}${suffix}`}</span>
                <span aria-hidden="true">•</span>
                <span>{`${habit.strengthScore ?? 0}%${targetText}`}</span>
              </span>
              {habit.isNumerical && (
                <span class="habit-progress-mini" style={{ color: habitColor }}>
                  {`${todayVal} / ${habit.targetValue || 100} ${habit.targetUnit || 'kali'}`}
                </span>
              )}
            </button>
            {habit.linkedDzikirId && (
              <button
                type="button"
                class="btn btn-tonal habit-launch-dzikir-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  launchLinkedDzikir(habit.linkedDzikirId);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <use href="#icon-1" />
                </svg>
                <span>{t('btn_launch_dzikir') || 'Mulai Dzikir'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div class="habit-days-strip">
        {recentDates.map((day) => {
          const entry = reps[day.dateStr];
          const { completed, partial, skipped } = core.getHabitCompletionStatus(habit, entry);
          const scheduled = core.isHabitScheduledOnDate(habit, day.dateStr);
          let cls = 'habit-day-bubble';
          if (completed) cls += ' completed';
          else if (partial) cls += ' partial';
          else if (skipped || !scheduled) cls += ' skipped';
          if (day.isToday) cls += ' today';
          const symbol = completed || partial ? '✓' : skipped || !scheduled ? '-' : '';
          const statusTxt = completed
            ? t('status_completed')
            : partial
              ? t('status_partial')
              : skipped || !scheduled
                ? t('status_skipped')
                : t('status_not_completed');
          const bubbleStyle: Record<string, string | number> = { '--habit-color': habitColor };

          return (
            <button
              key={day.dateStr}
              type="button"
              class={cls}
              style={bubbleStyle}
              aria-label={`${day.label}, ${statusTxt}`}
              aria-pressed={completed || partial ? 'true' : 'false'}
              onClick={(e) => {
                e.stopPropagation();
                if (!(scheduled || completed || partial)) {
                  openHabitLogModal(habit.id, day.dateStr);
                  return;
                }
                const existing = clickTimers.current[day.dateStr];
                if (existing) {
                  clearTimeout(existing);
                  delete clickTimers.current[day.dateStr];
                  openHabitLogModal(habit.id, day.dateStr);
                } else {
                  clickTimers.current[day.dateStr] = setTimeout(() => {
                    toggleHabitDay(habit.id, day.dateStr);
                    delete clickTimers.current[day.dateStr];
                  }, 250);
                }
              }}
            >
              <span class="day-label">{day.label}</span>
              <div class="day-circle">
                <span class="checkmark-icon">{symbol}</span>
              </div>
            </button>
          );
        })}
      </div>
    </li>
  );
}
