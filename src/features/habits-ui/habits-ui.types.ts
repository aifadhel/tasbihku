import { useCapability } from '../../app/slots.js';
import type { Habit, HabitRepetitionEntry } from '../../shared/state.schema.js';
import { state } from '../../shared/store.js';

export type RoutineSectionKey = 'pagi' | 'siang' | 'sore' | 'malam' | 'anytime';
export type HabitScheduleType = 'daily' | 'specific' | 'weekly' | 'interval';

export interface RecentDateItem {
  dateStr: string;
  label: string;
  isToday: boolean;
}

export interface HabitCompletionStatus {
  completed: boolean;
  partial: boolean;
  skipped: boolean;
}

export interface HabitStreaks {
  current: number;
  best: number;
}

export interface HabitItem extends Habit {
  description?: string;
  color?: string;
  tags?: string[];
  historicalCount?: number;
}

export interface HabitsCoreApi {
  getLocalDateString: (dateObj?: Date) => string;
  getRecentDates: () => RecentDateItem[];
  isHabitScheduledOnDate: (habit: HabitItem, dateStr: string) => boolean;
  isHabitCompletedOn: (habitId: string, dateStr: string) => boolean;
  getHabitCompletionStatus: (
    habit: HabitItem | undefined,
    entry: HabitRepetitionEntry | undefined
  ) => HabitCompletionStatus;
  getHabitStreaks: (habitId: string) => HabitStreaks;
  getHabitFrequency: (habit: HabitItem) => number;
  calculateHabitStrength: (habit: HabitItem) => number;
  calculateStreak: () => number;
  updateHabitMetricsCache: (habit: HabitItem) => void;
}

export interface HabitModalFormState {
  name: string;
  description: string;
  tagsText: string;
  routineSection: RoutineSectionKey;
  linkedDzikirId: string;
  isNumerical: boolean;
  targetValue: number;
  targetUnit: string;
  scheduleType: HabitScheduleType;
  scheduleDays: number[];
  weeklyTarget: number;
  intervalDays: number;
  anchorDate: string;
  reminderEnabled: boolean;
  reminderTime: string;
  color: string;
}

export interface HabitLogModalState {
  open: boolean;
  habitId: string | null;
  dateStr: string | null;
  value: number;
  note: string;
}

export interface StackingToastItem {
  id: number;
  habitName: string;
  fading: boolean;
}

export function getHabitsCore(): HabitsCoreApi | null {
  return useCapability<HabitsCoreApi>('habitsCore');
}

export function safeHabitColor(color?: string | null): string {
  if (!color || color === '#00897b') return color === '#00897b' ? '#4db6ac' : 'var(--md-sys-color-primary)';
  return color;
}

export function getHabitReps(habitId: string): Record<string, HabitRepetitionEntry> {
  const entry = state.habitRepetitions[habitId];
  if (entry && !Array.isArray(entry)) {
    return entry as Record<string, HabitRepetitionEntry>;
  }
  return {};
}

export function ensureHabitReps(habitId: string): Record<string, HabitRepetitionEntry> {
  const existing = state.habitRepetitions[habitId];
  if (existing && !Array.isArray(existing)) {
    return existing as Record<string, HabitRepetitionEntry>;
  }
  const fresh: Record<string, HabitRepetitionEntry> = {};
  state.habitRepetitions[habitId] = fresh;
  return fresh;
}
