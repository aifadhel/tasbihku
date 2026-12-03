import { ports } from '../../app/ports.js';
import { APP_VERSION } from '../../app/version.js';
import { registerTranslations, t } from '../../shared/i18n.js';
import { UPDATER_I18N } from './app-updater.i18n.js';
import { showModal } from './router-nav.js';
import { type UpdaterTone, updaterState } from './settings-shell.store.js';
import {
  compareVersions,
  findNewerCachedVersion,
  queryWorkerVersion,
  resolveUpdateVersion,
  type WorkerLike,
  waitForWorkerInstall
} from './sw-probe.js';

export { compareVersions };

registerTranslations(UPDATER_I18N);

interface SwRegistrationLike {
  installing?: WorkerLike | null;
  waiting?: WorkerLike | null;
  active?: WorkerLike | null;
  update: () => Promise<SwRegistrationLike | undefined>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

let isChecking = false;
let pendingUpdate: { version: string; registration: SwRegistrationLike | null } | null = null;

function setFooterStatus(text: string, tone: UpdaterTone = 'idle'): void {
  updaterState.value = { ...updaterState.value, statusText: text, tone, hasUpdate: tone === 'ready' };
}

function setCheckingUI(checking: boolean): void {
  updaterState.value = {
    ...updaterState.value,
    checking,
    statusText: checking ? t('update_status_checking') : updaterState.value.statusText,
    tone: checking ? 'idle' : updaterState.value.tone
  };
}

function reportErrorStatus(status: 'unsupported' | 'offline' | 'error', key: string): { status: string } {
  const msg = t(key);
  setFooterStatus(msg, 'error');
  void ports.notify.toast(msg);
  return { status };
}

export function syncVersionUI(): void {
  const ariaLabel = t('update_aria_label', { version: APP_VERSION });
  const versionText = `tasbihku-v${APP_VERSION}`;
  if (isChecking) {
    updaterState.value = { ...updaterState.value, versionText, ariaLabel };
    return;
  }
  const hasUpdate = Boolean(pendingUpdate);
  const ver = pendingUpdate?.version ? ` (v${pendingUpdate.version})` : '';
  updaterState.value = {
    checking: false,
    versionText,
    ariaLabel,
    statusText: hasUpdate ? t('update_status_ready', { ver }) : t('update_hint_idle'),
    tone: hasUpdate ? 'ready' : 'idle',
    hasUpdate
  };
}

export function resetUpdaterState(): void {
  isChecking = false;
  pendingUpdate = null;
}

async function applyPendingUpdate(reg: SwRegistrationLike | null, reloadFn?: () => void): Promise<void> {
  setFooterStatus(t('update_applying'), 'ready');
  if (reg?.waiting && typeof reg.waiting.postMessage === 'function') {
    await new Promise<void>((resolve) => {
      const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : null;
      const done = (): void => {
        clearTimeout(timer);
        sw?.removeEventListener?.('controllerchange', done);
        resolve();
      };
      const timer = setTimeout(done, 400);
      sw?.addEventListener?.('controllerchange', done);
      reg.waiting?.postMessage?.({ type: 'SKIP_WAITING' });
    });
  }
  if (typeof reloadFn === 'function') reloadFn();
  else if (typeof window !== 'undefined' && window.location) window.location.reload();
}

function promptApplyUpdate(
  version: string,
  reg: SwRegistrationLike | null,
  reloadFn?: () => void
): { status: 'update-available'; version?: string } {
  pendingUpdate = { version: version || '', registration: reg || null };
  const ver = version ? ` (v${version})` : '';
  setFooterStatus(t('update_status_ready', { ver }), 'ready');
  showModal(
    t('modal_update_avail_title'),
    t('update_modal_msg', { ver }),
    () => applyPendingUpdate(reg, reloadFn),
    false,
    () => syncVersionUI()
  );
  return version ? { status: 'update-available', version } : { status: 'update-available' };
}

export async function checkForAppUpdate(
  options: { reloadFn?: () => void } = {}
): Promise<{ status: string; version?: string }> {
  const { reloadFn } = options;
  if (isChecking) return { status: 'busy' };
  if (pendingUpdate) return promptApplyUpdate(pendingUpdate.version, pendingUpdate.registration, reloadFn);
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return reportErrorStatus('unsupported', 'update_status_unsupported');
  }
  if (navigator.onLine === false) return reportErrorStatus('offline', 'update_status_offline');

  isChecking = true;
  ports.system.setManualUpdateCheck(true);
  setCheckingUI(true);

  const sw = navigator.serviceWorker;
  const hadController = Boolean(sw.controller);
  let controllerChanged = false;
  let updateFound = false;
  let foundWorker: WorkerLike | null = null;
  let reg: SwRegistrationLike | null = null;
  const onControllerChange = (): void => {
    controllerChanged = true;
  };
  const onUpdateFound = (): void => {
    updateFound = true;
    if (reg?.installing) foundWorker = reg.installing;
  };

  try {
    const preCached = await findNewerCachedVersion(APP_VERSION);
    reg = ((await sw.getRegistration()) as unknown as SwRegistrationLike | undefined) ?? null;
    if (preCached) return promptApplyUpdate(preCached, reg, reloadFn);
    if (!reg && typeof sw.register === 'function') {
      reg = (await sw.register('./sw.js', { updateViaCache: 'none' })) as unknown as SwRegistrationLike;
    }
    if (!reg) throw new Error('Missing service worker registration');
    if (reg.waiting && hadController) {
      return promptApplyUpdate(await resolveUpdateVersion(APP_VERSION, reg.waiting), reg, reloadFn);
    }

    const prevActive = reg.active;
    sw.addEventListener?.('controllerchange', onControllerChange);
    reg.addEventListener?.('updatefound', onUpdateFound);
    await reg.update();

    const candidate = reg.installing || reg.waiting || foundWorker;
    const installed = candidate ? await waitForWorkerInstall(candidate) : false;
    const activeAfter = reg.waiting || reg.active || candidate;
    const newerVer = await resolveUpdateVersion(APP_VERSION, activeAfter);
    const reportedVer = await queryWorkerVersion(activeAfter);
    const sameOrOlder = Boolean(reportedVer && compareVersions(reportedVer, APP_VERSION) <= 0);
    const hasNewWorker = Boolean(
      hadController && (reg.waiting || updateFound || (installed && candidate !== prevActive) || controllerChanged)
    );

    if (newerVer || (hasNewWorker && !sameOrOlder)) {
      return promptApplyUpdate(newerVer, reg, reloadFn);
    }

    const latestMsg = t('update_status_latest', { version: APP_VERSION });
    setFooterStatus(latestMsg, 'idle');
    await ports.notify.toast(latestMsg);
    return { status: 'up-to-date', version: APP_VERSION };
  } catch (_) {
    const offline = typeof navigator !== 'undefined' && (navigator as { onLine?: boolean }).onLine === false;
    return reportErrorStatus(offline ? 'offline' : 'error', offline ? 'update_status_offline' : 'update_status_error');
  } finally {
    sw.removeEventListener?.('controllerchange', onControllerChange);
    reg?.removeEventListener?.('updatefound', onUpdateFound);
    isChecking = false;
    ports.system.setManualUpdateCheck(false);
    setCheckingUI(false);
  }
}
