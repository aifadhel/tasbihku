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
      <header class="top-bar" data-feature="settings-shell" data-part="header">
        <div class="flex-col header-greeting-col">
          <span class="text-sub body-small">{t('greeting')}</span>
          <input
            type="text"
            id="username-input"
            value={userName}
            placeholder={t('username_placeholder')}
            aria-label={t('username_placeholder')}
            autoComplete="off"
            spellcheck={false}
            onInput={(e) => {
              state.userName = e.currentTarget.value;
              saveState();
            }}
          />
        </div>
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t(appMode === 'tasbih' ? 'open_menu' : 'section_settings')}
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
            <use href={appMode === 'tasbih' ? '#icon-3' : '#icon-37'} />
          </svg>
        </button>
      </header>

      <div class="mode-switcher" id="app-mode-switcher">
        <button
          type="button"
          class={`mode-btn${appMode === 'tasbih' ? ' active' : ''}`}
          id="mode-tasbih-btn"
          aria-pressed={appMode === 'tasbih' ? 'true' : 'false'}
          onClick={() => switchAppMode('tasbih', true)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-1" />
          </svg>
          <span>{t('mode_tasbih')}</span>
        </button>
        <button
          type="button"
          class={`mode-btn${appMode !== 'tasbih' ? ' active' : ''}`}
          id="mode-habit-btn"
          aria-pressed={appMode !== 'tasbih' ? 'true' : 'false'}
          onClick={() => switchAppMode('habit', true)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-2" />
          </svg>
          <span>{t('mode_habit')}</span>
        </button>
      </div>

      <div id="install-prompt" class="install-prompt" style={{ display: bannerVisible ? 'flex' : 'none' }}>
        <div class="install-prompt-copy">
          <span class="label-large install-prompt-title">{t('install_app')}</span>
          <p class="body-small install-prompt-desc">{t('install_desc')}</p>
        </div>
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
