import type { VNode } from 'preact';
import { t } from '../../shared/i18n.js';
import { toggleScheduleDaysView, updateWeeklyTargetLabel } from './habits-modal-presets.js';
import { habitForm } from './habits-ui.store.js';

const WEEKDAY_OPTIONS = [
  { val: 1, key: 'day_mon' },
  { val: 2, key: 'day_tue' },
  { val: 3, key: 'day_wed' },
  { val: 4, key: 'day_thu' },
  { val: 5, key: 'day_fri' },
  { val: 6, key: 'day_sat' },
  { val: 0, key: 'day_sun' }
];

export function HabitModalScheduleFields(): VNode {
  const f = habitForm.value;

  const toggleDay = (dayVal: number): void => {
    const next = f.scheduleDays.includes(dayVal)
      ? f.scheduleDays.filter((d) => d !== dayVal)
      : [...f.scheduleDays, dayVal];
    habitForm.value = { ...f, scheduleDays: next };
  };

  return (
    <>
      <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-schedule-type">
        {t('habit_jadwal_kebiasaan')}
      </label>
      <select
        id="habit-schedule-type"
        value={f.scheduleType}
        onChange={(e) => toggleScheduleDaysView((e.currentTarget as HTMLSelectElement).value)}
      >
        <option value="daily">{t('habit_setiap_hari')}</option>
        <option value="specific">{t('habit_hari_tertentu')}</option>
        <option value="weekly">{t('habit_frekuensi_mingguan')}</option>
        <option value="interval">{t('habit_siklus_interval')}</option>
      </select>

      <div
        id="habit-schedule-days-container"
        style={{
          display: f.scheduleType === 'specific' ? 'flex' : 'none',
          flexDirection: 'column',
          marginBottom: '16px'
        }}
      >
        <span class="label-medium text-sub" style={{ marginBottom: '8px', display: 'block' }}>
          {t('habit_select_days')}
        </span>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
          {WEEKDAY_OPTIONS.map((d) => (
            <label key={d.val} class="day-checkbox-label" style={{ flex: 1, textAlign: 'center' }}>
              <input
                type="checkbox"
                class="habit-day-chk"
                value={d.val}
                checked={f.scheduleDays.includes(d.val)}
                style={{ display: 'none' }}
                onChange={() => toggleDay(d.val)}
              />
              <div class="day-chk-bubble">{t(d.key)}</div>
            </label>
          ))}
        </div>
      </div>

      <div
        id="habit-schedule-weekly-container"
        style={{
          display: f.scheduleType === 'weekly' ? 'flex' : 'none',
          flexDirection: 'column',
          marginBottom: '16px'
        }}
      >
        <label
          class="label-medium text-sub"
          style={{ marginBottom: '8px', display: 'block' }}
          for="habit-input-weekly-target"
        >
          {t('habit_target_per_minggu')}
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <input
            type="range"
            id="habit-input-weekly-target"
            min="1"
            max="6"
            value={f.weeklyTarget}
            style={{ margin: 0, flexGrow: 1 }}
            onInput={(e) => updateWeeklyTargetLabel((e.currentTarget as HTMLInputElement).value)}
          />
          <span
            id="weekly-target-label"
            style={{ fontWeight: 700, color: 'var(--md-sys-color-primary)', minWidth: '50px', textAlign: 'right' }}
          >
            {`${f.weeklyTarget} ${t('habit_kali')}`}
          </span>
        </div>
      </div>

      <div
        id="habit-schedule-interval-container"
        style={{
          display: f.scheduleType === 'interval' ? 'flex' : 'none',
          flexDirection: 'column',
          marginBottom: '16px'
        }}
      >
        <div style={{ display: 'flex', gap: '12px', marginBottom: '8px' }}>
          <div style={{ flex: 1 }}>
            <label
              class="label-medium text-sub"
              style={{ marginBottom: '8px', display: 'block' }}
              for="habit-input-interval-days"
            >
              {t('habit_ulangi_setiap_hari')}
            </label>
            <input
              type="number"
              id="habit-input-interval-days"
              min="2"
              max="365"
              value={f.intervalDays}
              style={{ width: '100%', marginBottom: 0, padding: '12px', fontFamily: 'inherit', fontSize: '0.95rem' }}
              onInput={(e) => {
                const n = Number.parseInt((e.currentTarget as HTMLInputElement).value, 10);
                habitForm.value = { ...habitForm.value, intervalDays: Number.isNaN(n) ? 2 : n };
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label
              class="label-medium text-sub"
              style={{ marginBottom: '8px', display: 'block' }}
              for="habit-input-anchor-date"
            >
              {t('habit_mulai_anchor')}
            </label>
            <input
              type="date"
              id="habit-input-anchor-date"
              value={f.anchorDate}
              style={{ width: '100%', marginBottom: 0, padding: '12px', fontFamily: 'inherit', fontSize: '0.95rem' }}
              onInput={(e) => {
                habitForm.value = { ...habitForm.value, anchorDate: (e.currentTarget as HTMLInputElement).value };
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
