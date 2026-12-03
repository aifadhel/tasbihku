import { emitEvent } from '../../app/command-bus.js';
import type { HabitRepetitionEntry } from '../../shared/state.schema.js';
import { saveState, state } from '../../shared/store.js';
import {
  getHabitCompletionStatus,
  getHabitFrequency,
  getLocalDateString,
  type HabitLike,
  isHabitScheduledOnDate
} from './habits-dates.js';

export interface StreakResult {
  current: number;
  best: number;
}

type RepMap = Record<string, HabitRepetitionEntry>;
const atNoon = (d: Date): Date => {
  d.setHours(12, 0, 0, 0);
  return d;
};

export function calculateHabitStrength(habit: HabitLike): number {
  const repetitions = state.habitRepetitions[habit.id] ?? {};
  const multiplier = 0.5 ** (getHabitFrequency(habit) / 13.0);
  const today = atNoon(new Date());

  let start = atNoon(new Date());
  start.setDate(start.getDate() - 90);
  if (habit.createdAt) {
    const created = atNoon(new Date(habit.createdAt));
    if (created > start) start = created;
  }

  let score = 0.0;
  const tempDate = atNoon(new Date(start));
  while (tempDate <= today) {
    const dateStr = getLocalDateString(tempDate);
    if (isHabitScheduledOnDate(habit, dateStr)) {
      const entry = repetitions[dateStr];
      let completed = 0;
      let isSkipped = false;
      if (entry) {
        if (entry.skipped) isSkipped = true;
        else if (habit.isNumerical) completed = Math.min(1.0, (entry.value || 0) / (habit.targetValue || 1));
        else completed = 1.0;
      }
      if (!isSkipped) score = score * multiplier + completed * (1 - multiplier);
    }
    tempDate.setDate(tempDate.getDate() + 1);
    atNoon(tempDate);
  }
  return Math.round(score * 100);
}

function getWeeklyStreaks(habit: HabitLike, repetitions: RepMap, keys: string[]): StreakResult {
  const target = habit.weeklyTarget || 3;
  const weeklyCompletions: Record<string, number> = {};
  for (const dateStr of keys) {
    if (getHabitCompletionStatus(habit, repetitions[dateStr]).completed) {
      const [yr = 1970, mo = 1, dy = 1] = dateStr.split('-').map(Number);
      const date = new Date(yr, mo - 1, dy);
      const sunday = new Date(date);
      sunday.setDate(date.getDate() - date.getDay());
      const sunStr = getLocalDateString(sunday);
      weeklyCompletions[sunStr] = (weeklyCompletions[sunStr] || 0) + 1;
    }
  }

  const start = new Date(habit.createdAt || Date.now());
  start.setDate(start.getDate() - start.getDay());
  start.setHours(12, 0, 0, 0);
  const today = new Date();
  const todaySunday = new Date(today);
  todaySunday.setDate(today.getDate() - today.getDay());
  todaySunday.setHours(12, 0, 0, 0);

  let running = 0;
  let best = 0;
  const temp = new Date(start);
  while (temp <= todaySunday) {
    const count = weeklyCompletions[getLocalDateString(temp)] || 0;
    const isCurrentWeek = temp.getTime() === todaySunday.getTime();
    if (count >= target) {
      running++;
      if (running > best) best = running;
    } else if (!isCurrentWeek) {
      running = 0;
    }
    temp.setDate(temp.getDate() + 7);
    temp.setHours(12, 0, 0, 0);
  }
  return { current: running, best: Math.max(best, running) };
}

function getDailyStreaks(habit: HabitLike, repetitions: RepMap, keys: string[]): StreakResult {
  const sortedReps = [...keys].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  let start = new Date(habit.createdAt || Date.now());
  const oldestKey = sortedReps[0];
  if (oldestKey) {
    const oldest = new Date(oldestKey);
    if (oldest < start) start = oldest;
  }
  atNoon(start);
  const today = atNoon(new Date());
  const multiplier = 0.5 ** (getHabitFrequency(habit) / 13.0);

  let running = 0;
  let best = 0;
  let graceUsed = false;
  let runningScore = 0.0;
  const temp = atNoon(new Date(start));

  while (temp <= today) {
    const dateStr = getLocalDateString(temp);
    if (isHabitScheduledOnDate(habit, dateStr)) {
      const { completed: isCompleted, skipped: isSkipped } = getHabitCompletionStatus(habit, repetitions[dateStr]);
      if (!isSkipped) runningScore = runningScore * multiplier + (isCompleted ? 1 : 0) * (1 - multiplier);
      if (isCompleted) {
        running++;
        graceUsed = false;
        if (running > best) best = running;
      } else if (!isSkipped && temp.getTime() !== today.getTime()) {
        if (!graceUsed && runningScore * 100 >= 80) graceUsed = true;
        else {
          running = 0;
          graceUsed = false;
        }
      }
    }
    temp.setDate(temp.getDate() + 1);
    temp.setHours(12, 0, 0, 0);
  }
  return { current: running, best: Math.max(best, running) };
}

export function getHabitStreaks(habitId: string): StreakResult {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return { current: 0, best: 0 };
  const repetitions = state.habitRepetitions[habitId] ?? {};
  const keys = Object.keys(repetitions);
  if (keys.length === 0) return { current: 0, best: 0 };
  if (habit.scheduleType === 'weekly') return getWeeklyStreaks(habit, repetitions, keys);
  return getDailyStreaks(habit, repetitions, keys);
}

export function updateHabitMetricsCache(habit: HabitLike | null | undefined): void {
  if (!habit) return;
  const streaks = getHabitStreaks(habit.id);
  habit.currentStreak = streaks.current;
  habit.bestStreak = streaks.best;
  habit.strengthScore = calculateHabitStrength(habit);
}

export function refreshAllHabitMetricsCache(): void {
  if (!state.habits) return;
  for (const habit of state.habits) {
    updateHabitMetricsCache(habit);
  }
}

export function checkAndTriggerLinkedHabit(linkedId: string, notifyStacking = false): string[] {
  if (!state.habits) return [];
  const todayStr = getLocalDateString();
  let updatedAny = false;
  const completedHabits: string[] = [];

  for (const habit of state.habits) {
    if (!habit.archived && habit.linkedDzikirId === linkedId) {
      if (!state.habitRepetitions[habit.id]) state.habitRepetitions[habit.id] = {};
      const reps = state.habitRepetitions[habit.id];
      if (!reps) continue;
      const entry = reps[todayStr];
      const done = Boolean(
        entry && (habit.isNumerical ? (entry.value ?? 0) >= (habit.targetValue ?? 1) : !entry.skipped)
      );
      if (!done) {
        reps[todayStr] = {
          value: habit.isNumerical ? habit.targetValue || 100 : 1,
          note: entry?.note ? entry.note : 'Otomatis via Dzikir Stacking'
        };
        state.habitRepetitions[habit.id] = reps;
        updateHabitMetricsCache(habit);
        completedHabits.push(habit.name ?? '');
        updatedAny = true;
      }
    }
  }

  if (updatedAny) {
    saveState();
    if (notifyStacking && completedHabits.length > 0) {
      emitEvent('habits:completed-linked', { names: completedHabits });
    }
  }
  return completedHabits;
}
