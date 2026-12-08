import './dzikir-custom.css';

import type { JSX } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { registerSlot } from '../../app/slots.js';
import { getLocalizedText, registerTranslations, t } from '../../shared/i18n.js';
import { saveState, state, stateSignals } from '../../shared/store.js';

registerTranslations({
  id: {
    dzikir_pages_count: '{count} Halaman',
    dzikir_target_chip: 'Target: {target}',
    btn_edit: 'Edit',
    btn_edit_named: 'Edit {name}'
  },
  en: {
    dzikir_pages_count: '{count} Pages',
    dzikir_target_chip: 'Target: {target}',
    btn_edit: 'Edit',
    btn_edit_named: 'Edit {name}'
  }
});

export function CustomDzikirListView(): JSX.Element {
  void stateSignals.language.value;
  const list = stateSignals.customList.value || [];

  if (list.length === 0) {
    return (
      <div class="custom-dzikir-empty-card" data-feature="dzikir-custom" data-part="list-empty">
        <div class="custom-dzikir-empty-icon">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <use href="#icon-27" />
          </svg>
        </div>
        <span class="text-sub body-medium">{t('custom_empty_hint') || 'Belum ada dzikir custom tersimpan.'}</span>
        <div class="custom-dzikir-empty-actions">
          <button
            type="button"
            class="m3-btn-action"
            onClick={() => dispatch('dzikir:open-editor', { type: 'new' }).catch(() => {})}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
            </svg>
            <span>{t('btn_header_create')}</span>
          </button>
          <button
            type="button"
            class="btn btn-outlined"
            aria-label={t('btn_receive_dzikir')}
            onClick={() => dispatch('dzikir:open-receive').catch(() => {})}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-35" />
            </svg>
            <span>{t('btn_header_receive')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {list.map((item, index) => {
        const name = getLocalizedText(item.name, state.language || 'id');
        const pages = item.pages || [];
        const totalTarget = pages.reduce((acc, c) => acc + (c.target || 0), 0);

        return (
          <div key={String(item.id)} class="custom-dzikir-card" data-feature="dzikir-custom" data-part="card">
            <button
              type="button"
              class="custom-dzikir-card-top"
              aria-label={`${name} - ${t('btn_launch_dzikir')}`}
              onClick={() => dispatch('dzikir:start-player', { type: 'custom', id: item.id }).catch(() => {})}
            >
              <div class="custom-dzikir-info">
                <span class="custom-dzikir-title">{name}</span>
                <div class="custom-dzikir-meta">
                  <span class="custom-dzikir-meta-chip">
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <use href="#icon-27" />
                    </svg>
                    <span>{t('dzikir_pages_count', { count: pages.length })}</span>
                  </span>
                  <span class="custom-dzikir-meta-chip">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <use href="#icon-7" />
                    </svg>
                    <span>{t('dzikir_target_chip', { target: totalTarget })}</span>
                  </span>
                </div>
              </div>
              <div class="custom-dzikir-play-badge" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <use href="#icon-22" />
                </svg>
              </div>
            </button>

            <div class="custom-dzikir-toolbar">
              <button
                type="button"
                class="btn-tonal-mini"
                aria-label={`${t('btn_share_dzikir')} ${name}`}
                title={t('btn_share_dzikir') || 'Bagikan Dzikir'}
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch('dzikir:share', { id: item.id }).catch(() => {});
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <use href="#icon-34" />
                </svg>
              </button>
              <button
                type="button"
                class="btn-tonal-mini"
                aria-label={t('btn_edit_named', { name })}
                title={t('btn_edit')}
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch('dzikir:open-editor', { type: 'custom', id: item.id }).catch(() => {});
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                </svg>
              </button>
              <button
                type="button"
                class="btn-tonal-mini btn-danger-mini"
                aria-label={`${t('btn_delete')} ${name}`}
                title={t('btn_delete') || 'Hapus'}
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch('ui:show-modal', {
                    title: t('modal_delete_dzikir_title'),
                    message: t('modal_delete_dzikir_msg', { name }),
                    onYes: () => {
                      state.customList.splice(index, 1);
                      saveState();
                    }
                  }).catch(() => {});
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </>
  );
}

let slotRegistered = false;

export function renderCustomList(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('menu-custom', () => <CustomDzikirListView />, 10);
}
