import { onEvent, registerCommand } from '../../app/command-bus.js';
import { registerCapability } from '../../app/slots.js';
import * as dates from './habits-dates.js';
import { exportHabitCSV, generateHabitCSVData } from './habits-export.js';
import * as metrics from './habits-metrics.js';

export function initFeature(): void {
  registerCapability('habitsCore', {
    ...dates,
    ...metrics,
    exportHabitCSV,
    generateHabitCSVData
  });
  registerCommand('habits:track-activity', dates.trackActivity);
  registerCommand('habits:check-linked', (payload) => {
    const obj = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : null;
    const linkedId = typeof payload === 'string' ? payload : String(obj?.linkedId ?? '');
    return metrics.checkAndTriggerLinkedHabit(linkedId, Boolean(obj?.notifyStacking));
  });
  registerCommand('habits:refresh-cache', metrics.refreshAllHabitMetricsCache);
  registerCommand('habits:export-csv', (payload) => {
    const obj = typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : null;
    const habitId = typeof payload === 'string' ? payload : String(obj?.habitId ?? obj?.arg ?? '');
    exportHabitCSV(habitId);
  });
  onEvent('app:booted', metrics.refreshAllHabitMetricsCache);
}
