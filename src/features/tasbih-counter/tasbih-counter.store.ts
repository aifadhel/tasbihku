import { computed, signal } from '@preact/signals';
import { state, stateSignals } from '../../shared/store.js';

export interface NumberModalState {
  open: boolean;
  title: string;
  desc: string;
  value: string;
}

export interface TimeModalState {
  open: boolean;
  minutes: string;
  seconds: string;
}

export function formatTime(ms: number): string {
  const safe = Math.max(0, ms);
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const centiseconds = Math.floor((safe % 1000) / 10);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export const stopwatchElapsedMs = signal(0);
export const stopwatchRunning = signal(false);
export const timerRemainingSec = signal<number | null>(null);
export const timerTargetSec = signal<number | null>(null);
export const timerRunning = signal(false);

export const freePopSeq = signal(0);
export const freeMilestoneSeq = signal(0);

export const numberModalState = signal<NumberModalState>({
  open: false,
  title: '',
  desc: '',
  value: '0'
});

export const timeModalState = signal<TimeModalState>({
  open: false,
  minutes: '05',
  seconds: '00'
});

export const freeTargetDisplay = computed<string>(() =>
  stateSignals.targetLimit.value > 0 ? String(stateSignals.targetLimit.value) : '∞'
);

export const stopwatchDisplay = computed<string>(() => formatTime(stopwatchElapsedMs.value));

export const timerDisplay = computed<string>(() =>
  timerRemainingSec.value !== null ? formatDuration(timerRemainingSec.value) : '00:00'
);

export const dashboardResetEnabled = computed<boolean>(() => {
  const mode = stateSignals.dashboardMode.value || 'counting';
  if (mode === 'counting') return (stateSignals.freeCount.value || 0) > 0;
  if (mode === 'stopwatch') return stopwatchElapsedMs.value > 0 || stopwatchRunning.value;
  if (mode === 'timer') return timerRemainingSec.value !== null || timerTargetSec.value !== null || timerRunning.value;
  return false;
});

export const dashboardResetLabelKey = computed<string>(() => {
  const mode = stateSignals.dashboardMode.value || 'counting';
  if (mode === 'counting') return 'modal_reset_free_title';
  if (mode === 'stopwatch') return 'modal_reset_stopwatch_title';
  if (mode === 'timer') return 'modal_reset_timer_title';
  return 'btn_reset';
});

export function syncTasbihSignalsFromState(): void {
  stopwatchElapsedMs.value = state.stopwatch?.elapsedTime ?? 0;
  stopwatchRunning.value = Boolean(state.stopwatch?.running);
  timerTargetSec.value = state.timer?.targetDuration ?? null;
  timerRemainingSec.value = state.timer?.remainingTime ?? null;
  timerRunning.value = Boolean(state.timer?.running);
}
