import { computed, signal } from '@preact/signals';
import { stateSignals } from '../../shared/store.js';

export interface NumberModalState {
  open: boolean;
  title: string;
  desc: string;
  value: string;
}

export interface TargetProgress {
  inCycle: number;
  target: number;
  cycles: number;
  pct: number;
}

export const freePopSeq = signal(0);
export const freeMilestoneSeq = signal(0);

export const numberModalState = signal<NumberModalState>({
  open: false,
  title: '',
  desc: '',
  value: '0'
});

export const freeTargetDisplay = computed<string>(() =>
  stateSignals.targetLimit.value > 0 ? String(stateSignals.targetLimit.value) : '∞'
);

export const freeTargetProgress = computed<TargetProgress | null>(() => {
  const target = stateSignals.targetLimit.value;
  if (target <= 0) return null;
  const count = Math.max(0, stateSignals.freeCount.value || 0);
  const cycles = Math.floor(count / target);
  const inCycle = count === 0 ? 0 : count % target === 0 ? target : count % target;
  const pct = Math.min(100, Math.round((inCycle / target) * 100));
  return { inCycle, target, cycles, pct };
});

export const dashboardResetEnabled = computed<boolean>(() => (stateSignals.freeCount.value || 0) > 0);
