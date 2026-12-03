import type { VNode } from 'preact';
import { t } from '../../shared/i18n.js';
import { permanentDeleteHabit, restoreHabit, toggleArchivedSection } from './habits-list.logic.js';
import { archivedExpanded } from './habits-ui.store.js';
import type { HabitItem } from './habits-ui.types.js';

export function ArchivedHabitsSection({ archived }: { archived: HabitItem[] }): VNode | null {
  if (archived.length === 0) return null;
  const expanded = archivedExpanded.value;

  return (
    <div class="archived-section-wrapper">
      <button
        type="button"
        class="archived-section-header"
        style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', font: 'inherit' }}
        onClick={() => toggleArchivedSection()}
      >
        <span class="archived-section-title">{t('archived_title', { count: archived.length })}</span>
        <svg
          id="archived-section-chevron"
          class={`archived-section-chevron${expanded ? ' expanded' : ''}`}
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
        </svg>
      </button>
      <div id="archived-section-content" class={`archived-section-content${expanded ? ' expanded' : ''}`}>
        {archived.map((h) => (
          <div key={h.id} class="habit-card archived">
            <div class="habit-info">
              <div
                class="habit-color-indicator"
                style={{ backgroundColor: h.color || 'var(--md-sys-color-primary)' }}
              />
              <div class="habit-details">
                <span class="habit-title">{h.name}</span>
                <span class="habit-desc">{h.description || t('archived_desc')}</span>
              </div>
            </div>
            <div class="archived-actions">
              <button
                type="button"
                class="btn btn-restore"
                onClick={(e) => {
                  e.stopPropagation();
                  restoreHabit(h.id);
                }}
              >
                {t('btn_restore_habit')}
              </button>
              <button
                type="button"
                class="btn btn-permanent-delete"
                onClick={(e) => {
                  e.stopPropagation();
                  permanentDeleteHabit(h.id);
                }}
              >
                {t('btn_delete_habit')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
