import type { VNode } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { drawScoreTrendCanvas } from './habits-charts-canvas.js';
import { getHabitReps, getHabitsCore, type HabitItem, safeHabitColor } from './habits-ui.types.js';

export function FrequencyChart({ habit }: { habit: HabitItem }): VNode | null {
  const core = getHabitsCore();
  if (!core) return null;

  const repetitions = getHabitReps(habit.id);
  const keys = Object.keys(repetitions);
  const weeks: Array<{ label: string; count: number }> = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let i = 9; i >= 0; i--) {
    const weekEnd = new Date(today);
    weekEnd.setDate(today.getDate() - i * 7);
    weekEnd.setDate(weekEnd.getDate() + (6 - weekEnd.getDay()));
    weekEnd.setHours(12, 0, 0, 0);
    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekEnd.getDate() - 6);
    weekStart.setHours(12, 0, 0, 0);

    let count = 0;
    for (const dateStr of keys) {
      const [yr, mo, dy] = dateStr.split('-').map(Number);
      const repDate = new Date(yr ?? 2026, (mo ?? 1) - 1, dy ?? 1);
      repDate.setHours(12, 0, 0, 0);
      if (
        repDate >= weekStart &&
        repDate <= weekEnd &&
        core.getHabitCompletionStatus(habit, repetitions[dateStr]).completed
      ) {
        count++;
      }
    }
    weeks.push({
      label: `${String(weekStart.getDate()).padStart(2, '0')}/${String(weekStart.getMonth() + 1).padStart(2, '0')}`,
      count
    });
  }

  const maxCount = Math.max(...weeks.map((w) => w.count), 1);
  const habitColor = safeHabitColor(habit.color);
  const svgWidth = 316;
  const svgHeight = 120;
  const padX = 12;
  const barPadding = 3;
  const barWidth = (svgWidth - padX * 2) / weeks.length - barPadding;
  const chartHeight = svgHeight - 36;
  const valStyle = {
    fontSize: '10px',
    fill: 'var(--md-sys-color-on-background)',
    fontFamily: 'var(--font-family-base)',
    fontWeight: 700
  };
  const lblStyle = {
    fontSize: '9px',
    fill: 'var(--md-sys-color-on-surface-variant)',
    fontFamily: 'var(--font-family-base)',
    fontWeight: 600
  };

  return (
    <svg role="img" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="xMidYMid meet">
      <title>{t('habit_frekuensi_mingguan_chart')}</title>
      {weeks.map((w, i) => {
        const x = padX + i * (barWidth + barPadding);
        const barH = (w.count / maxCount) * chartHeight;
        const y = 16 + chartHeight - barH;
        return (
          <g key={`${w.label}-${i}`}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              rx="3"
              ry="3"
              fill={habitColor}
              opacity={w.count > 0 ? 0.85 : 0.15}
            />
            {w.count > 0 && (
              <text x={x + barWidth / 2} y={y - 4} text-anchor="middle" class="chart-bar-value" style={valStyle}>
                {w.count}
              </text>
            )}
            {(i % 2 === 0 || i === weeks.length - 1) && (
              <text
                x={x + barWidth / 2}
                y={svgHeight - 4}
                text-anchor="middle"
                class="chart-bar-label"
                style={lblStyle}
              >
                {w.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function ScoreTrendChart({ habit, tick }: { habit: HabitItem; tick: number }): VNode {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const repetitions = getHabitReps(habit.id);
  const habitAge = habit.createdAt ? Math.floor((Date.now() - habit.createdAt) / 86400000) : 0;
  const hasData = habitAge >= 7 && Object.keys(repetitions).length > 0;

  useEffect(() => {
    void tick;
    const canvasEl = canvasRef.current;
    const core = getHabitsCore();
    if (!hasData || !canvasEl || !core) return;
    const draw = (): void => drawScoreTrendCanvas(canvasEl, habit, repetitions, core);
    draw();
    if (typeof ResizeObserver === 'undefined' || !canvasEl.parentElement) return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(canvasEl.parentElement);
    return () => observer.disconnect();
  }, [habit, hasData, repetitions, tick]);

  if (!hasData) {
    return <div class="habit-chart-empty">{t('habit_chart_not_enough_data')}</div>;
  }
  const aria = `${t('habit_tren_konsistensi')}: ${habit.name}, ${habit.strengthScore ?? 0}%`;
  return (
    <canvas id="habit-detail-score-trend" ref={canvasRef} role="img" aria-label={aria} style={{ display: 'block' }}>
      {aria}
    </canvas>
  );
}
