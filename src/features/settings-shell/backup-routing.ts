import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import type { AppState } from '../../shared/state-defaults.js';
import { getState, state, updateState } from '../../shared/store.js';
import { showModal, showPage } from './router-nav.js';
import { switchAppMode, switchDashboardMode } from './shell-modes.js';

export function exportData(): void {
  try {
    const json = JSON.stringify(state);
    const filename = `tasbihku_backup_${new Date().toISOString().slice(0, 10)}.json`;
    const anchor = document.createElement('a');
    let objectUrl = '';
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      objectUrl = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      anchor.setAttribute('href', objectUrl);
    } else {
      anchor.setAttribute('href', `data:text/json;charset=utf-8,${encodeURIComponent(json)}`);
    }
    anchor.setAttribute('download', filename);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    if (objectUrl && typeof URL.revokeObjectURL === 'function') {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
    ports.media.vibrate([50, 50]);
    void ports.notify.toast(t('toast_backup_downloaded'));
  } catch (_) {
    showModal(t('modal_backup_error_title'), t('modal_backup_error_msg'), null, true);
  }
}

export function triggerImport(): void {
  const importFileEl = document.getElementById('import-file');
  if (importFileEl) importFileEl.click();
}

export async function parseBackupJson(
  rawText: string
): Promise<{ ok: true; data: Partial<AppState> } | { ok: false; reason: 'parse-error' | 'invalid-schema' }> {
  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch (_) {
    return { ok: false, reason: 'parse-error' };
  }

  const { validateBackupPayload } = await import('../../shared/state.schema.js');
  const validated = validateBackupPayload(raw);
  if (!validated.ok || typeof validated.data.freeCount === 'undefined') {
    return { ok: false, reason: 'invalid-schema' };
  }
  return { ok: true, data: validated.data as Partial<AppState> };
}

export function importDataProcess(file: File): void {
  const reader = new FileReader();
  reader.onload = async (e: ProgressEvent<FileReader>) => {
    const content = typeof e.target?.result === 'string' ? e.target.result : '';
    const result = await parseBackupJson(content);
    if (!result.ok) {
      const msgKey = result.reason === 'parse-error' ? 'modal_restore_failed_msg' : 'modal_restore_invalid_msg';
      showModal(t('modal_backup_error_title'), t(msgKey), null, true);
      return;
    }

    showModal(t('modal_restore_title'), t('modal_restore_msg'), async () => {
      updateState(result.data, false);
      await ports.storage.savePersistedState(getState() as unknown as Record<string, unknown>).catch(() => {});
      window.location.reload();
    });
  };
  reader.onerror = () => {
    showModal(t('modal_backup_error_title'), t('modal_restore_failed_msg'), null, true);
  };
  reader.readAsText(file);
  const importFileEl = document.getElementById('import-file') as HTMLInputElement | null;
  if (importFileEl) importFileEl.value = '';
}

export function handleHashRouting(): void {
  if (typeof window === 'undefined') return;
  let startPage = 'page-dashboard';
  const pathname = window.location.pathname.replace(/\/$/, '') || '/';
  const hash = window.location.hash;

  const routeDeepLink = (token: string): void => {
    switchAppMode('tasbih', false);
    if (typeof history !== 'undefined') history.replaceState({ pageId: 'page-menu' }, '', '#page-menu');
    showPage('page-menu', false);
    setTimeout(() => dispatch('dzikir:handle-deeplink', { token }).catch(() => {}), 150);
  };

  if (hash === '#share-target=1') {
    switchAppMode('tasbih', false);
    if (typeof history !== 'undefined') history.replaceState({ pageId: 'page-menu' }, '', '#page-menu');
    showPage('page-menu', false);
    void dispatch('dzikir:handle-share-target').catch(() => {});
    return;
  }

  const hashToken = hash?.startsWith('#d=') ? hash.slice(3) : hash?.startsWith('#dzikir=') ? hash.slice(8) : null;
  if (hashToken) {
    routeDeepLink(hashToken);
    return;
  }
  const searchParams = window.location.search ? new URLSearchParams(window.location.search) : null;
  const dzikirQuery = searchParams ? (searchParams.get('d') ?? searchParams.get('dzikir')) : null;
  if (dzikirQuery) {
    routeDeepLink(dzikirQuery);
    return;
  }

  if (pathname === '/about' || hash === '#page-about') startPage = 'page-about';
  else if (hash === '#page-player-pagi' || hash === '#page-player-petang') {
    const kind = hash === '#page-player-pagi' ? 'pagi' : 'petang';
    startPage = 'page-player';
    setTimeout(() => {
      switchAppMode('tasbih', false);
      dispatch('dzikir:start-player', { type: kind }).catch(() => {});
    }, 100);
  } else if (hash === '#page-menu') {
    startPage = 'page-menu';
    switchAppMode('tasbih', false);
  } else if (hash === '#page-dashboard-timer') {
    startPage = 'page-dashboard';
    switchAppMode('tasbih', false);
    switchDashboardMode('timer');
  } else if (hash === '#page-dashboard-habit') {
    startPage = 'page-dashboard';
    switchAppMode('habit', false);
  } else if (typeof history !== 'undefined' && (history.state as { pageId?: string } | null)?.pageId) {
    startPage = (history.state as { pageId: string }).pageId;
  }

  const targetUrl =
    startPage === 'page-about' ? '/about' : startPage === 'page-dashboard' && !hash ? '/' : `#${startPage}`;
  if (typeof history !== 'undefined') history.replaceState({ pageId: startPage }, '', targetUrl);
  showPage(startPage, false);
}
