import './settings-shell.css';

import type { JSX } from 'preact';
import { preloadFeature } from '../../app/feature-registry.js';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, state, stateSignals } from '../../shared/store.js';
import { dismissInstallPrompt, promptAppInstall } from './app-installer.js';
import { showPage } from './router-nav.js';
import { installState } from './settings-shell.store.js';
import { switchAppMode } from './shell-modes.js';

export function DashboardShellView(): JSX.Element {
  void stateSignals.language.value;
  const userName = stateSignals.userName.value;
  const appMode = stateSignals.appMode.value || 'tasbih';
  const bannerVisible = installState.value.bannerVisible;

  return (
    <>
      <div class="top-bar" data-feature="settings-shell" data-part="header">
        <div class="flex-col" style={{ flexGrow: 1 }}>
          <span class="text-sub body-small">{t('greeting')}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="text"
              id="username-input"
              value={userName}
              placeholder={t('username_placeholder')}
              aria-label={t('username_placeholder')}
              autoComplete="off"
              spellcheck={false}
              onInput={(e) => {
                state.userName = (e.currentTarget as HTMLInputElement).value;
                saveState();
              }}
            />
          </div>
        </div>
        <div class="mode-switcher" id="app-mode-switcher" style={{ marginInlineEnd: '8px' }}>
          <button
            type="button"
            class={`mode-btn${appMode === 'tasbih' ? ' active' : ''}`}
            id="mode-tasbih-btn"
            aria-label={t('mode_tasbih')}
            aria-pressed={appMode === 'tasbih' ? 'true' : 'false'}
            onClick={() => switchAppMode('tasbih', true)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-1" />
            </svg>
          </button>
          <button
            type="button"
            class={`mode-btn${appMode !== 'tasbih' ? ' active' : ''}`}
            id="mode-habit-btn"
            aria-label={t('mode_habit')}
            aria-pressed={appMode !== 'tasbih' ? 'true' : 'false'}
            onClick={() => switchAppMode('habit', true)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-2" />
            </svg>
          </button>
        </div>
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t('open_menu')}
          onPointerEnter={() => {
            preloadFeature('dzikir-guided');
            preloadFeature('dzikir-custom');
          }}
          onFocus={() => {
            preloadFeature('dzikir-guided');
            preloadFeature('dzikir-custom');
          }}
          onClick={() => showPage('page-menu')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-3" />
          </svg>
        </button>
      </div>

      <div id="install-prompt" style={{ display: bannerVisible ? 'block' : 'none' }}>
        <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
          {t('install_app')}
        </span>
        <p class="body-medium" style={{ marginBottom: '12px' }}>
          {t('install_desc')}
        </p>
        <div class="install-prompt-actions">
          <button
            type="button"
            class="btn btn-filled label-medium install-prompt-btn"
            id="btn-install"
            onClick={() => {
              void promptAppInstall();
            }}
          >
            {t('install_now')}
          </button>
          <button
            type="button"
            class="btn btn-text label-medium install-prompt-dismiss"
            id="btn-install-dismiss"
            onClick={() => dismissInstallPrompt()}
          >
            {t('btn_close')}
          </button>
        </div>
      </div>
    </>
  );
}

let slotRegistered = false;

export function mountDashboardShell(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('app-nav', () => <DashboardShellView />, 10);
}
