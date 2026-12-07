import type { VNode } from 'preact';
import { t } from '../../shared/i18n.js';
import { getHabitReps, getHabitsCore, type HabitItem } from './habits-ui.types.js';

export function HeatmapChart({ habit }: { habit: HabitItem }): VNode | null {
  const core = getHabitsCore();
  if (!core) return null;

  const repetitions = getHabitReps(habit.id);
  const habitColor = habit.color || 'var(--md-sys-color-primary)';
  const daysToShow = 91;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - daysToShow + 1);

  const tileSize = 12;
  const gap = 3;
  const cols = Math.ceil(daysToShow / 7);

  const items: Array<{
    dateStr: string;
    x: number;
    y: number;
    fill: string;
    stroke: string;
    opacity: number;
    skipped: boolean;
    title: string;
  }> = [];

  for (let i = 0; i < daysToShow; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    d.setHours(12, 0, 0, 0);
    const dateStr = core.getLocalDateString(d);
    const { completed, partial, skipped } = core.getHabitCompletionStatus(habit, repetitions[dateStr]);
    const scheduled = core.isHabitScheduledOnDate(habit, dateStr);
    const x = Math.floor(i / 7) * (tileSize + gap);
    const y = d.getDay() * (tileSize + gap);

    let fill = 'var(--md-sys-color-surface-container-highest)';
    let stroke = 'none';
    let opacity = 1;
    if (completed) fill = habitColor;
    else if (partial) {
      fill = habitColor;
      opacity = 0.5;
    } else if (skipped) {
      stroke = habitColor;
      fill = 'transparent';
      opacity = 0.5;
    } else if (!scheduled) {
      fill = 'var(--md-sys-color-surface-container-high)';
      stroke = 'var(--md-sys-color-outline-variant)';
      opacity = 0.5;
    }

    const status = completed
      ? `: ${t('status_completed')}`
      : partial
        ? `: ${t('status_partial')}`
        : skipped
          ? `: ${t('status_skipped')}`
          : !scheduled
            ? `: ${t('status_holiday')}`
            : '';

    items.push({ dateStr, x, y, fill, stroke, opacity, skipped, title: `${dateStr}${status}` });
  }

  return (
    <svg
      role="img"
      viewBox={`0 0 ${cols * (tileSize + gap)} ${7 * (tileSize + gap)}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: '100%', height: 'auto', maxHeight: '140px' }}
    >
      <title>{t('habit_riwayat_90_hari')}</title>
      {items.map((item) => (
        <g key={item.dateStr}>
          <rect
            x={item.x}
            y={item.y}
            width={tileSize}
            height={tileSize}
            rx="2"
            ry="2"
            fill={item.fill}
            stroke={item.stroke}
            stroke-width="1"
            opacity={item.opacity}
          >
            <title>{item.title}</title>
          </rect>
          {item.skipped && (
            <line
              x1={item.x + 2}
              y1={item.y + tileSize / 2}
              x2={item.x + tileSize - 2}
              y2={item.y + tileSize / 2}
              stroke={habitColor}
              stroke-width="1"
              opacity="0.8"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

export function DayOfWeekChart({ habit }: { habit: HabitItem }): VNode | null {
  const core = getHabitsCore();
  if (!core) return null;

  const repetitions = getHabitReps(habit.id);
  const daysCount = [0, 0, 0, 0, 0, 0, 0];
  const daysLabel = [t('day_sun'), t('day_mon'), t('day_tue'), t('day_wed'), t('day_thu'), t('day_fri'), t('day_sat')];

  for (const dateStr of Object.keys(repetitions)) {
    if (core.getHabitCompletionStatus(habit, repetitions[dateStr]).completed) {
      const [yr, mo, dy] = dateStr.split('-').map(Number);
      const dayIdx = new Date(yr ?? 2026, (mo ?? 1) - 1, dy ?? 1).getDay();
      daysCount[dayIdx] = (daysCount[dayIdx] ?? 0) + 1;
    }
  }

  const maxCount = Math.max(...daysCount, 1);
  const habitColor = habit.color || 'var(--md-sys-color-primary)';
  const svgWidth = 300;
  const svgHeight = 120;
  const barPadding = 8;
  const barWidth = (svgWidth - 20) / 7 - barPadding;
  const chartHeight = svgHeight - 36;

  return (
    <svg role="img" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="xMidYMid meet">
      <title>{t('habit_distribusi_hari')}</title>
      {daysCount.map((count, i) => {
        const x = 10 + i * (barWidth + barPadding);
        const barHeight = (count / maxCount) * chartHeight;
        const y = 16 + chartHeight - barHeight;
        return (
          <g key={daysLabel[i]}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx="4"
              ry="4"
              fill={habitColor}
              opacity={count > 0 ? 0.85 : 0.15}
            />
            {count > 0 && (
              <text
                x={x + barWidth / 2}
                y={y - 4}
                text-anchor="middle"
                class="chart-bar-value"
                style={{
                  fontSize: '10px',
                  fill: 'var(--md-sys-color-on-background)',
                  fontFamily: 'var(--font-family-base)',
                  fontWeight: 700
                }}
              >
                {count}
              </text>
            )}
            <text
              x={x + barWidth / 2}
              y={svgHeight - 4}
              text-anchor="middle"
              class="chart-bar-label"
              style={{
                fontSize: '10px',
                fill: 'var(--md-sys-color-outline)',
                fontFamily: 'var(--font-family-base)',
                fontWeight: 600
              }}
            >
              {daysLabel[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
