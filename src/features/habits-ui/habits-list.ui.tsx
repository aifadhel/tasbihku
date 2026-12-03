import type { VNode } from 'preact';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { ArchivedHabitsSection } from './habits-archived.ui.js';
import { HabitCard } from './habits-cards.ui.js';
import { findDropTargetBeforeId, reorderHabitByDrop } from './habits-drag.js';
import { toggleRoutineSection } from './habits-list.logic.js';
import { openHabitModal } from './habits-modal.logic.js';
import { activeHabitFilter, bumpHabitsRender, collapsedVersion, renderTick } from './habits-ui.store.js';
import { getHabitsCore, type HabitItem, type RoutineSectionKey } from './habits-ui.types.js';
import { HabitFilterBar, HabitTodayProgressCard } from './habits-widgets.ui.js';
import './habits-archived-toast.css';
import './habits-containers.css';
import './habits-controls.css';
import './habits-sections.css';
import './habits-ui.css';

const SECTION_KEYS: RoutineSectionKey[] = ['pagi', 'siang', 'sore', 'malam', 'anytime'];

export function renderHabits(): void {
  bumpHabitsRender();
}

export function HabitsDashboardView(): VNode {
  void stateSignals.language.value;
  void stateSignals.habitRepetitions.value;
  void collapsedVersion.value;
  void renderTick.value;

  const core = getHabitsCore();
  const allHabits = (stateSignals.habits.value || []) as HabitItem[];
  const allActive = allHabits.filter((h) => !h.archived);
  const archived = allHabits.filter((h) => h.archived);
  const todayStr = core ? core.getLocalDateString() : new Date().toISOString().slice(0, 10);
  const recentDates = core ? core.getRecentDates() : [];

  const totalHabits = allActive.length;
  const completedToday = core ? allActive.filter((h) => core.isHabitCompletedOn(h.id, todayStr)).length : 0;

  const uniqueTags = new Set<string>();
  for (const h of allActive) {
    if (Array.isArray(h.tags)) {
      for (const tag of h.tags) uniqueTags.add(tag);
    }
  }
  const tags = Array.from(uniqueTags).sort();
  const filterTag = activeHabitFilter.value;
  const visibleHabits = filterTag ? allActive.filter((h) => h.tags?.includes(filterTag)) : allActive;

  const sectionTitle: Record<RoutineSectionKey, string> = {
    pagi: t('routine_pagi'),
    siang: t('routine_siang'),
    sore: t('routine_sore'),
    malam: t('routine_malam'),
    anytime: t('routine_anytime')
  };
  const grouped: Record<RoutineSectionKey, HabitItem[]> = { pagi: [], siang: [], sore: [], malam: [], anytime: [] };
  for (const h of visibleHabits) {
    const sec = (
      SECTION_KEYS.includes(h.routineSection as RoutineSectionKey) ? h.routineSection : 'anytime'
    ) as RoutineSectionKey;
    grouped[sec].push(h);
  }

  return (
    <>
      <HabitTodayProgressCard completedToday={completedToday} totalHabits={totalHabits} />
      <HabitFilterBar tags={tags} />

      <div
        id="habit-list-container"
        data-feature="habits-ui"
        data-part="dashboard"
        style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}
      >
        {visibleHabits.length === 0 && (
          <div class="habit-empty-card">
            <div class="habit-empty-icon">
              <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <use href="#icon-24" />
              </svg>
            </div>
            <div class="label-large" style={{ marginBottom: '8px' }}>
              {t('habit_empty_title')}
            </div>
            <div class="text-sub" style={{ fontSize: '0.85rem' }}>
              {t('habit_empty_desc')}
            </div>
          </div>
        )}

        {SECTION_KEYS.map((secKey) => {
          const habitsInSec = grouped[secKey];
          if (habitsInSec.length === 0) return null;
          const isCollapsed = ports.storage.getRoutineCollapsed(secKey);
          const done = core ? habitsInSec.filter((h) => core.isHabitCompletedOn(h.id, todayStr)).length : 0;

          return (
            <div key={secKey} class="routine-section">
              <button
                type="button"
                class="routine-section-header"
                style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', font: 'inherit' }}
                onClick={() => toggleRoutineSection(secKey)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    class="routine-section-title"
                    style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--md-sys-color-primary)' }}
                  >
                    {sectionTitle[secKey]}
                  </span>
                  <span
                    class="routine-section-count"
                    style={{
                      fontSize: '0.8rem',
                      background: 'rgba(255,255,255,0.05)',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      opacity: 0.8
                    }}
                  >
                    {`${done}/${habitsInSec.length}`}
                  </span>
                </div>
                <svg
                  class={`routine-section-chevron${isCollapsed ? '' : ' expanded'}`}
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  style={{
                    transition: 'transform 0.2s ease',
                    transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)'
                  }}
                >
                  <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
                </svg>
              </button>
              <ul
                class={`routine-section-content${isCollapsed ? ' collapsed' : ''}`}
                data-section={secKey}
                style={{
                  display: isCollapsed ? 'none' : 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '8px 0',
                  margin: 0,
                  listStyle: 'none'
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const draggedId = e.dataTransfer?.getData('text/plain');
                  if (!draggedId) return;
                  reorderHabitByDrop(draggedId, secKey, findDropTargetBeforeId(e.currentTarget, e.clientY, draggedId));
                }}
              >
                {habitsInSec.map((habit) => (
                  <HabitCard key={habit.id} habit={habit} recentDates={recentDates} todayStr={todayStr} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <ArchivedHabitsSection archived={archived} />
      <div
        style={{ marginTop: 'auto', marginBottom: '20px', display: 'flex', justifyContent: 'center', width: '100%' }}
      >
        <button
          type="button"
          class="btn btn-filled"
          style={{ maxWidth: '250px' }}
          onClick={() => openHabitModal('new', null)}
        >
          {t('habit_add_btn')}
        </button>
      </div>
    </>
  );
}
