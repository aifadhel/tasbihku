import { dispatch, onEvent, registerCommand } from '../../app/command-bus.js';
import { loadFeature } from '../../app/feature-registry.js';
import { ports } from '../../app/ports.js';
import { registerPageHook } from '../../app/slots.js';
import { applyTranslations, registerTranslations, setLanguage } from '../../shared/i18n.js';
import type { AppState } from '../../shared/state-defaults.js';
import { saveState, state, subscribe } from '../../shared/store.js';
import { dismissInstallPrompt, promptAppInstall, syncInstallUI } from './app-installer.js';
import { checkForAppUpdate, syncVersionUI } from './app-updater.js';
import { exportData, handleHashRouting, importDataProcess, triggerImport } from './backup-routing.js';
import { closeModal, goBack, initRouterListeners, showModal, showPage } from './router-nav.js';
import aboutI18n from './settings-about.i18n.json';
import { mountSettingsAbout } from './settings-about.ui.js';
import menuI18n from './settings-menu.i18n.json';
import { mountSettingsMenu } from './settings-menu.ui.js';
import { mountSettingsModal } from './settings-modal.ui.js';
import shellI18n from './settings-shell.i18n.json';
import type { ModalCallback } from './settings-shell.store.js';
import { mountDashboardShell } from './settings-shell.ui.js';
import { switchAppMode, switchDashboardMode, syncLocalizedModeLabels, updateResetButtonState } from './shell-modes.js';
import * as theme from './theme-settings.js';

let initialized = false;
let shellAbort: AbortController | null = null;

interface CmdPayload {
  arg?: string;
  value?: string | number;
  checked?: boolean;
  pageId?: string;
  pushToHistory?: boolean;
  fallback?: string;
  mode?: string;
  save?: boolean;
  language?: string;
  file?: File;
  title?: string;
  message?: string;
  onYes?: ModalCallback;
  isAlert?: boolean;
  onNo?: (() => void) | null;
}

const asPayload = (p: unknown): CmdPayload => (p && typeof p === 'object' ? (p as CmdPayload) : {});

function mountAllShellViews(): void {
  mountDashboardShell();
  mountSettingsMenu();
  mountSettingsAbout();
  mountSettingsModal();
}

function initShellUI(): void {
  if (typeof document === 'undefined') return;
  mountAllShellViews();
  theme.applyOledMode(state.oledMode);
  theme.hydrateThemeOverrides();
  theme.syncVibrationSupport();
  ports.media.applyVibrationCapability();
  theme.updateArabicFontSize(state.arabicFontSize, false);
  switchDashboardMode(state.dashboardMode || 'counting');
  switchAppMode(state.appMode || 'tasbih', false);
  handleHashRouting();
  syncVersionUI();
  syncInstallUI();
}

function registerShellCommands(): void {
  const numOrStr = (raw: unknown, fallback: string | number): string | number => {
    const p = asPayload(raw);
    return p.value ?? p.arg ?? (typeof raw === 'string' || typeof raw === 'number' ? raw : fallback);
  };
  registerCommand('ui:show-modal', (raw) => {
    const p = asPayload(raw);
    showModal(p.title ?? '', p.message ?? '', p.onYes ?? null, Boolean(p.isAlert), p.onNo ?? null);
  });
  registerCommand('ui:close-modal', () => closeModal(false));
  registerCommand('ui:update-reset-btn', updateResetButtonState);
  registerCommand('settings:show-page', (raw) => {
    const p = asPayload(raw);
    showPage(p.pageId ?? p.arg ?? (typeof raw === 'string' ? raw : 'page-dashboard'), p.pushToHistory ?? true);
  });
  registerCommand('settings:go-back', (raw) => {
    const p = asPayload(raw);
    goBack(p.fallback ?? p.arg ?? (typeof raw === 'string' ? raw : 'page-dashboard'));
  });
  registerCommand('settings:switch-app-mode', (raw) => {
    const p = asPayload(raw);
    const mode = (p.mode ?? p.arg ?? (typeof raw === 'string' ? raw : 'tasbih')) as AppState['appMode'];
    switchAppMode(mode, p.save ?? true);
  });
  registerCommand('settings:switch-dashboard-mode', (raw) => {
    const p = asPayload(raw);
    switchDashboardMode((p.mode ?? p.arg ?? (typeof raw === 'string' ? raw : 'counting')) as AppState['dashboardMode']);
  });
  registerCommand('settings:set-language', (raw) => {
    const p = asPayload(raw);
    const lang = p.arg ?? (p.value ? String(p.value) : undefined) ?? p.language ?? (typeof raw === 'string' ? raw : '');
    if (lang) setLanguage(lang);
  });
  registerCommand('settings:toggle-wakelock', (raw) =>
    ports.system.toggleWakeLock(Boolean(asPayload(raw).checked ?? raw))
  );
  registerCommand('settings:toggle-oled', (raw) => theme.toggleOledMode(Boolean(asPayload(raw).checked ?? raw)));
  registerCommand('settings:toggle-sound', (raw) => theme.toggleSoundMode(Boolean(asPayload(raw).checked ?? raw)));
  registerCommand('settings:toggle-vibration', (raw) =>
    theme.toggleVibrationMode(Boolean(asPayload(raw).checked ?? raw))
  );
  registerCommand('settings:set-vibration-interval', (raw) => theme.updateVibrationInterval(numOrStr(raw, 0)));
  registerCommand('settings:set-arabic-size', (raw) => theme.updateArabicFontSize(numOrStr(raw, 2.5)));
  registerCommand('settings:toggle-pagi-reminder', (raw) =>
    theme.toggleDzikirReminder('pagi', Boolean(asPayload(raw).checked ?? raw))
  );
  registerCommand('settings:set-pagi-time', (raw) => theme.updateDzikirReminderTime('pagi', String(numOrStr(raw, ''))));
  registerCommand('settings:toggle-petang-reminder', (raw) =>
    theme.toggleDzikirReminder('petang', Boolean(asPayload(raw).checked ?? raw))
  );
  registerCommand('settings:set-petang-time', (raw) =>
    theme.updateDzikirReminderTime('petang', String(numOrStr(raw, '')))
  );
  registerCommand('settings:export-data', exportData);
  registerCommand('settings:trigger-import', triggerImport);
  registerCommand('settings:import-data', (raw) => {
    const file = asPayload(raw).file;
    if (file) importDataProcess(file);
  });
  registerCommand('settings:update-username', (raw) => {
    state.userName = String(asPayload(raw).value ?? '');
    saveState();
  });
  registerCommand('settings:init-ui', initShellUI);
  registerCommand('settings:handle-routing', handleHashRouting);
  registerCommand('settings:check-update', () => checkForAppUpdate());
  registerCommand('settings:install-app', () => promptAppInstall());
  registerCommand('settings:dismiss-install', () => dismissInstallPrompt());
}

function syncDashboardPage(): void {
  const tasbihView = document.getElementById('tasbih-dashboard-view');
  const habitView = document.getElementById('habit-dashboard-view');
  const isTasbih = state.appMode === 'tasbih';
  if (tasbihView) tasbihView.style.display = isTasbih ? 'flex' : 'none';
  if (habitView) habitView.style.display = isTasbih ? 'none' : 'flex';
  if (isTasbih) {
    if (state.keepScreenOn) void ports.system.requestWakeLock();
  } else {
    ports.system.releaseWakeLock();
    dispatch('habits:render').catch(() => {});
  }
  dispatch('habits:render-stats').catch(() => {});
}

function onLanguageChanged(): void {
  applyTranslations();
  syncLocalizedModeLabels();
  syncVersionUI();
  for (const cmd of ['dzikir:render-custom-list', 'habits:render', 'habits:render-stats', 'habits:update-streak']) {
    dispatch(cmd).catch(() => {});
  }
  if (document.getElementById('page-player')?.classList.contains('active')) {
    dispatch('dzikir:player-update').catch(() => {});
  }
}

export function initFeature(): void {
  registerTranslations(shellI18n);
  registerTranslations(menuI18n);
  registerTranslations(aboutI18n);
  initRouterListeners();
  mountAllShellViews();
  registerShellCommands();
  if (initialized) return;
  initialized = true;

  onEvent('app:booted', initShellUI);
  registerPageHook('page-menu', () => {
    loadFeature('dzikir-guided').catch(() => {});
    dispatch('dzikir:render-custom-list').catch(() => {});
  });
  registerPageHook('page-dashboard', syncDashboardPage);

  subscribe('activityLog', () => {
    dispatch('habits:render-stats').catch(() => {});
    dispatch('habits:update-streak').catch(() => {});
  });
  subscribe(['habits', 'habitRepetitions'], () => dispatch('habits:render').catch(() => {}));
  subscribe('themeProfile', () => theme.hydrateThemeOverrides());

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    shellAbort?.abort();
    shellAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const opts = shellAbort ? { signal: shellAbort.signal } : undefined;
    window.addEventListener('languageChanged', onLanguageChanged, opts);
    window.addEventListener('hashchange', handleHashRouting, opts);
    window.addEventListener('installPromptChanged', syncInstallUI, opts);
  }
}
