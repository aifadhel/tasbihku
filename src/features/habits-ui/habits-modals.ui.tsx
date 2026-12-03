import type { VNode } from 'preact';
import { HabitDetailModalView } from './habits-detail.ui.js';
import { HabitLogModalView } from './habits-log-modal.ui.js';
import { HabitModalView } from './habits-modal.ui.js';

export function HabitsModalsRoot(): VNode {
  return (
    <>
      <HabitModalView />
      <HabitDetailModalView />
      <HabitLogModalView />
    </>
  );
}
