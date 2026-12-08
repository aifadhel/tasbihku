import type { VNode } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { bumpHabitsRender, renderTick } from './habits-ui.store.js';
import { getHabitsCore } from './habits-ui.types.js';
import './habits-charts.css';

export function updateStreakBadge(): void {
  bumpHabitsRender();
  if (typeof document === 'undefined') return;
  const core = getHabitsCore();
  const streakBadge = document.getElementById('streak-badge');
  const streakCount = document.getElementById('streak-count');
  if (!streakBadge || !streakCount || !core) return;
  const streak = core.calculateStreak();
  if (streak > 0) {
    streakCount.textContent = String(streak);
    streakBadge.style.display = 'flex';
  } else {
    streakBadge.style.display = 'none';
  }
}

export function renderStats(): void {
  bumpHabitsRender();
}

export function HabitStatsView(): VNode {
  void stateSignals.language.value;
  void renderTick.value;
  const core = getHabitsCore();
  const uniqueDates = Array.from(new Set(stateSignals.activityLog.value || []));
  const dateSet = new Set(uniqueDates);
  const today = new Date();

  const tiles: Array<{ dateStr: string; active: boolean }> = [];
  let activeDaysCount = 0;

  if (core) {
    for (let i = 90; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = core.getLocalDateString(d);
      const active = dateSet.has(dateStr);
      if (active) activeDaysCount++;
      tiles.push({ dateStr, active });
    }
  }

  const currentStreak = core ? core.calculateStreak() : 0;

  return (
    <>
      <header class="top-bar">
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t('menu_title')}
          onClick={() => dispatch('settings:go-back', { arg: 'page-menu' }).catch(() => {})}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-10" />
          </svg>
        </button>
        <h1 class="title-medium">{t('stats_title')}</h1>
        <div class="top-bar-spacer" />
      </header>

      <div class="card mt-2">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '16px'
          }}
        >
          <span class="label-large">{t('stats_90_days')}</span>
          <span id="total-days-active" class="label-medium" style={{ color: 'var(--md-sys-color-primary)' }}>
            {t('stats_active_days', { count: activeDaysCount })}
          </span>
        </div>
        <div id="activity-heatmap" class="heatmap-container">
          {tiles.map((tile) => (
            <div
              key={tile.dateStr}
              class={`heatmap-tile${tile.active ? ' active' : ''}`}
              title={`${tile.dateStr}${tile.active ? `: ${t('status_active_day')}` : ''}`}
            />
          ))}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '8px',
            marginTop: '12px',
            fontSize: '0.75rem',
            color: 'var(--md-sys-color-on-surface-variant)'
          }}
        >
          <span>{t('stats_less')}</span>
          <div
            style={{
              width: '10px',
              height: '10px',
              background: 'var(--md-sys-color-surface-container-high)',
              borderRadius: '2px'
            }}
          />
          <div
            style={{
              width: '10px',
              height: '10px',
              background: 'var(--md-sys-color-primary)',
              opacity: 0.5,
              borderRadius: '2px'
            }}
          />
          <div
            style={{
              width: '10px',
              height: '10px',
              background: 'var(--md-sys-color-primary)',
              borderRadius: '2px'
            }}
          />
          <span>{t('stats_more')}</span>
        </div>
      </div>

      <div class="card">
        <span class="label-large" style={{ display: 'block', marginBottom: '12px' }}>
          {t('stats_achievements')}
        </span>
        <div id="stats-summary" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
            <span class="body-small habit-stat-label">{t('stats_total_sessions')}</span>
            <span id="stat-total-sessions" class="title-large">
              {uniqueDates.length}
            </span>
          </div>
          <div class="flex-col m3-card-tile" style={{ padding: '12px' }}>
            <span class="body-small habit-stat-label">{t('stats_current_streak')}</span>
            <span id="stat-current-streak" class="title-large habit-streak-value">
              {currentStreak}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
