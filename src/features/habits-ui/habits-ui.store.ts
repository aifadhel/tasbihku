import { signal } from '@preact/signals';
import type { HabitLogModalState, HabitModalFormState, StackingToastItem } from './habits-ui.types.js';

export function createDefaultHabitForm(todayStr?: string): HabitModalFormState {
  return {
    name: '',
    description: '',
    tagsText: '',
    routineSection: 'anytime',
    linkedDzikirId: '',
    isNumerical: false,
    targetValue: 100,
    targetUnit: 'kali',
    scheduleType: 'daily',
    scheduleDays: [0, 1, 2, 3, 4, 5, 6],
    weeklyTarget: 3,
    intervalDays: 2,
    anchorDate: todayStr ?? new Date().toISOString().slice(0, 10),
    reminderEnabled: false,
    reminderTime: '08:00',
    color: '#8cd6b5'
  };
}

export const activeHabitFilter = signal<string | null>(null);
export const archivedExpanded = signal<boolean>(false);
export const collapsedVersion = signal<number>(0);
export const renderTick = signal<number>(0);
export const celebrateHeartbeat = signal<boolean>(false);
export const stackingToasts = signal<StackingToastItem[]>([]);

export const habitModalOpen = signal<boolean>(false);
export const habitModalMode = signal<'new' | 'edit'>('new');
export const habitEditingId = signal<string | null>(null);
export const habitForm = signal<HabitModalFormState>(createDefaultHabitForm());

export const habitDetailId = signal<string | null>(null);
export const habitDetailRefreshTick = signal<number>(0);
export const calendarYear = signal<number>(new Date().getFullYear());
export const calendarMonth = signal<number>(new Date().getMonth());

export const habitLogState = signal<HabitLogModalState>({
  open: false,
  habitId: null,
  dateStr: null,
  value: 0,
  note: ''
});

export function bumpHabitsRender(): void {
  renderTick.value += 1;
}
