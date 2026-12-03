import type { JSX } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { Slot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';

const GUIDED_ROWS = [
  ['pagi', 'dzikir_pagi_title', 'dzikir_pagi_desc', 'Edit Dzikir Pagi'],
  ['petang', 'dzikir_petang_title', 'dzikir_petang_desc', 'Edit Dzikir Petang'],
  ['wirid', 'wirid_title', 'wirid_desc', 'Edit Wirid Shalat']
] as const;

export function MenuTasbihSections(): JSX.Element {
  void stateSignals.language.value;
  const isTasbih = (stateSignals.appMode.value || 'tasbih') === 'tasbih';

  return (
    <div id="menu-tasbih-sections" style={{ display: isTasbih ? 'block' : 'none' }}>
      <section class="menu-section menu-section--first" aria-labelledby="section-daily-wirid-heading">
        <span id="section-daily-wirid-heading" class="menu-section-title">
          {t('section_daily_wirid')}
        </span>
        {GUIDED_ROWS.map(([arg, titleKey, descKey, editAria]) => (
          <div key={arg} class="dzikir-row">
            <button
              type="button"
              class="btn btn-list-item"
              onClick={() => dispatch('dzikir:start-player', { arg }).catch(console.error)}
            >
              <div class="dzikir-row-content">
                <span class="dzikir-row-title">{t(titleKey)}</span>
                <span class="dzikir-row-desc">{t(descKey)}</span>
              </div>
            </button>
            <button
              type="button"
              class="btn btn-icon-edit"
              aria-label={editAria}
              onClick={() => dispatch('dzikir:open-editor', { arg }).catch(console.error)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <use href="#icon-11" />
              </svg>
            </button>
          </div>
        ))}
      </section>

      <section class="menu-section" aria-labelledby="section-custom-heading">
        <div class="menu-section-header">
          <span id="section-custom-heading" class="menu-section-title">
            {t('section_custom')}
          </span>
          <div class="menu-section-actions">
            <button
              type="button"
              class="m3-chip-action"
              aria-label={t('btn_receive_dzikir')}
              onClick={() => dispatch('dzikir:open-receive').catch(console.error)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <use href="#icon-35" />
              </svg>
              <span>{t('btn_header_receive')}</span>
            </button>
            <button
              type="button"
              class="m3-btn-action"
              aria-label={t('create_new')}
              onClick={() => dispatch('dzikir:open-editor', { arg: 'new' }).catch(console.error)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
              </svg>
              <span>{t('btn_header_create')}</span>
            </button>
          </div>
        </div>
        <div id="custom-list-container">
          <Slot name="menu-custom" />
        </div>
      </section>
    </div>
  );
}
