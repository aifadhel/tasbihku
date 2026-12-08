import type { HabitRepetitionEntry } from '../../shared/state.schema.js';
import { type HabitItem, type HabitsCoreApi, safeHabitColor } from './habits-ui.types.js';

export function drawScoreTrendCanvas(
  canvasEl: HTMLCanvasElement,
  habit: HabitItem,
  repetitions: Record<string, HabitRepetitionEntry>,
  core: HabitsCoreApi
): void {
  const container = canvasEl.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const cssWidth = container?.clientWidth || 300;
  const cssHeight = 120;
  canvasEl.width = cssWidth * dpr;
  canvasEl.height = cssHeight * dpr;

  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  const multiplier = 0.5 ** (core.getHabitFrequency(habit) / 13.0);

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  let start = new Date();
  start.setDate(start.getDate() - 90);
  start.setHours(12, 0, 0, 0);
  if (habit.createdAt) {
    const created = new Date(habit.createdAt);
    created.setHours(12, 0, 0, 0);
    if (created > start) start = created;
  }

  const scores: number[] = [];
  let score = 0.0;
  const tempDate = new Date(start);
  while (tempDate <= today) {
    const dateStr = core.getLocalDateString(tempDate);
    const entry = repetitions[dateStr];
    if (core.isHabitScheduledOnDate(habit, dateStr) && !entry?.skipped) {
      const completed = entry
        ? habit.isNumerical
          ? Math.min(1.0, (entry.value || 0) / (habit.targetValue || 1))
          : 1.0
        : 0;
      score = score * multiplier + completed * (1 - multiplier);
    }
    scores.push(Math.round(score * 100));
    tempDate.setDate(tempDate.getDate() + 1);
    tempDate.setHours(12, 0, 0, 0);
  }
  if (scores.length === 0) return;

  const pad = { top: 12, right: 38, bottom: 20, left: 6 };
  const chartW = cssWidth - pad.left - pad.right;
  const chartH = cssHeight - pad.top - pad.bottom;
  const computed = typeof getComputedStyle === 'function' ? getComputedStyle(canvasEl) : null;
  const primaryColor = computed?.getPropertyValue('--md-sys-color-primary').trim() || '#8cd6b5';
  const tertiaryColor = computed?.getPropertyValue('--md-sys-color-tertiary').trim() || '#dcc48c';
  const surfaceColor = computed?.getPropertyValue('--md-sys-color-surface').trim() || '#0e1b15';
  const color = habit.color ? safeHabitColor(habit.color) : primaryColor;
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const thresholdY = pad.top + chartH * 0.2;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = tertiaryColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left, thresholdY);
  ctx.lineTo(cssWidth - pad.right, thresholdY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '600 10px sans-serif';
  ctx.fillStyle = tertiaryColor;
  ctx.globalAlpha = 0.85;
  ctx.textAlign = 'left';
  ctx.fillText('80%', cssWidth - pad.right + 4, thresholdY + 3);
  ctx.restore();

  const points = scores.map((s, i) => ({
    x: pad.left + (i / Math.max(scores.length - 1, 1)) * chartW,
    y: pad.top + chartH * (1 - s / 100)
  }));
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return;

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.moveTo(first.x, pad.top + chartH);
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.lineTo(last.x, pad.top + chartH);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p) ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = surfaceColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '700 11px sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const labelY =
    Math.abs(last.y - thresholdY) < 14 ? (last.y <= thresholdY ? thresholdY - 12 : thresholdY + 15) : last.y + 4;
  ctx.fillText(`${scores[scores.length - 1]}%`, last.x + 6, Math.max(10, Math.min(cssHeight - 6, labelY)));
}
