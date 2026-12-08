import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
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
  const [intervalText, setIntervalText] = useState(String(f.intervalDays));

  useEffect(() => {
    setIntervalText(String(f.intervalDays));
  }, [f.intervalDays]);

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

      <fieldset
        id="habit-schedule-days-container"
        style={{
          display: f.scheduleType === 'specific' ? 'block' : 'none',
          border: 0,
          margin: '0 0 16px',
          minInlineSize: 0,
          padding: 0
        }}
      >
        <legend class="label-medium text-sub" style={{ marginBottom: '8px', padding: 0 }}>
          {t('habit_select_days')}
        </legend>
        <div class="habit-schedule-days-grid">
          {WEEKDAY_OPTIONS.map((d) => (
            <label key={d.val} class="day-checkbox-label">
              <input
                type="checkbox"
                class="habit-day-chk sr-only"
                value={d.val}
                checked={f.scheduleDays.includes(d.val)}
                onChange={() => toggleDay(d.val)}
              />
              <div class="day-chk-bubble">{t(d.key)}</div>
            </label>
          ))}
        </div>
      </fieldset>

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
            class="m3-slider"
            min="1"
            max="6"
            value={f.weeklyTarget}
            aria-valuetext={`${f.weeklyTarget} ${t('habit_kali')}`}
            style={
              { '--slider-pct': `${((f.weeklyTarget - 1) / 5) * 100}%`, margin: 0, flexGrow: 1 } as Record<
                string,
                string | number
              >
            }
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
        <div class="habit-two-col-row">
          <div>
            <label
              class="label-medium text-sub"
              style={{ marginBottom: '8px', display: 'block' }}
              for="habit-input-interval-days"
            >
              {t('habit_ulangi_setiap_hari')}
            </label>
            <input
              type="number"
              inputMode="numeric"
              id="habit-input-interval-days"
              min="2"
              max="365"
              value={intervalText}
              style={{ width: '100%', marginBottom: 0, padding: '12px', fontFamily: 'inherit', fontSize: '1rem' }}
              onInput={(e) => {
                const raw = (e.currentTarget as HTMLInputElement).value;
                setIntervalText(raw);
                const n = Number.parseInt(raw, 10);
                if (!Number.isNaN(n) && n >= 2 && n <= 365) habitForm.value = { ...habitForm.value, intervalDays: n };
              }}
              onBlur={() => {
                const n = Number.parseInt(intervalText, 10);
                const valid = Number.isNaN(n) ? 2 : Math.max(2, Math.min(365, n));
                setIntervalText(String(valid));
                if (valid !== habitForm.value.intervalDays)
                  habitForm.value = { ...habitForm.value, intervalDays: valid };
              }}
            />
          </div>
          <div>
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
              style={{ width: '100%', marginBottom: 0, padding: '12px', fontFamily: 'inherit', fontSize: '1rem' }}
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
