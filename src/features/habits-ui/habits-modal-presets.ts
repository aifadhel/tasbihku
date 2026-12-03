import { t } from '../../shared/i18n.js';
import { habitForm } from './habits-ui.store.js';
import type { HabitScheduleType, RoutineSectionKey } from './habits-ui.types.js';

export function toggleScheduleDaysView(val: string): void {
  const next = (['daily', 'specific', 'weekly', 'interval'].includes(val) ? val : 'daily') as HabitScheduleType;
  habitForm.value = { ...habitForm.value, scheduleType: next };
  if (typeof document !== 'undefined') {
    const setDisp = (id: string, show: boolean): void => {
      const el = document.getElementById(id);
      if (el) el.style.display = show ? 'flex' : 'none';
    };
    setDisp('habit-schedule-days-container', next === 'specific');
    setDisp('habit-schedule-weekly-container', next === 'weekly');
    setDisp('habit-schedule-interval-container', next === 'interval');
  }
}

export function toggleHabitNumericalFields(checked: boolean): void {
  habitForm.value = { ...habitForm.value, isNumerical: Boolean(checked) };
}

export function updateWeeklyTargetLabel(val: string | number): void {
  const parsed = Number.parseInt(String(val), 10);
  habitForm.value = { ...habitForm.value, weeklyTarget: Number.isNaN(parsed) ? 3 : parsed };
}

export function applyHabitPreset(presetType: string): void {
  const presets: Record<
    string,
    {
      name: string;
      desc: string;
      routine: RoutineSectionKey;
      numerical: boolean;
      targetVal: number;
      targetUnit: string;
      color: string;
    }
  > = {
    tilawah: {
      name: t('preset_tilawah_name'),
      desc: t('preset_tilawah_desc'),
      routine: 'anytime',
      numerical: true,
      targetVal: 1,
      targetUnit: 'juz',
      color: '#8cd6b5'
    },
    dhuha: {
      name: t('preset_dhuha_name'),
      desc: t('preset_dhuha_desc'),
      routine: 'pagi',
      numerical: true,
      targetVal: 2,
      targetUnit: 'rakaat',
      color: '#dcc48c'
    },
    sedekah: {
      name: t('preset_sedekah_name'),
      desc: t('preset_sedekah_desc'),
      routine: 'pagi',
      numerical: false,
      targetVal: 1,
      targetUnit: 'kali',
      color: '#ff8a65'
    },
    tahajjud: {
      name: t('preset_tahajjud_name'),
      desc: t('preset_tahajjud_desc'),
      routine: 'malam',
      numerical: true,
      targetVal: 2,
      targetUnit: 'rakaat',
      color: '#4fc3f7'
    }
  };
  const data = presets[presetType];
  if (!data) return;
  habitForm.value = {
    ...habitForm.value,
    name: data.name,
    description: data.desc,
    routineSection: data.routine,
    isNumerical: data.numerical,
    targetValue: data.targetVal,
    targetUnit: data.targetUnit,
    color: data.color
  };
}
