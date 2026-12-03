import { dispatch } from '../app/command-bus.js';
import { t } from './i18n.js';
import { saveState, state } from './store.js';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

let wakeLock: WakeLockSentinel | null = null;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let manualUpdateCheck = false;
let installBound = false;
let installDismissed = false;

export function setManualUpdateCheck(active: boolean): void {
  manualUpdateCheck = Boolean(active);
}

const setInstallBox = (show: boolean): void => {
  const b = typeof document !== 'undefined' ? document.getElementById('install-prompt') : null;
  if (b) b.style.display = show ? 'block' : 'none';
};

const notifyInstall = (): void => {
  if (typeof CustomEvent !== 'undefined' && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('installPromptChanged'));
  }
};

export function isAppInstalled(): boolean {
  return Boolean(
    (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)')?.matches) ||
      (typeof navigator !== 'undefined' && (navigator as NavigatorWithStandalone).standalone === true)
  );
}

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

export function clearDeferredInstallPrompt(): void {
  deferredPrompt = null;
}

export function dismissInstallBanner(): void {
  installDismissed = true;
  setInstallBox(false);
}

export async function requestWakeLock(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
    }
  } catch (err) {
    console.error('Wake Lock failed:', err);
  }
}

export function releaseWakeLock(): void {
  if (wakeLock !== null) {
    void wakeLock.release().then(() => {
      wakeLock = null;
    });
  }
}

export function toggleWakeLock(isChecked: boolean): void {
  state.keepScreenOn = isChecked;
  saveState();
  if (isChecked) void requestWakeLock();
  else releaseWakeLock();
}

export function initWakeLockVisibility(): void {
  if (typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', async () => {
    if (wakeLock !== null && document.visibilityState === 'visible' && state.keepScreenOn) {
      await requestWakeLock();
    }
  });
}

export function initServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const registerSw = (): void => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (!manualUpdateCheck && newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              dispatch('ui:show-modal', {
                title: t('modal_update_avail_title'),
                message: t('modal_update_avail_msg'),
                onYes: () => window.location.reload()
              }).catch(() => {});
            }
          });
        });
      })
      .catch((err) => console.error('SW registration failed', err));
  };
  if (typeof document !== 'undefined' && document.readyState === 'complete') registerSw();
  else if (typeof window !== 'undefined') window.addEventListener('load', registerSw, { once: true });
}

export function captureInstallPrompt(): void {
  if (installBound || typeof window === 'undefined') return;
  installBound = true;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    if (!installDismissed && !isAppInstalled()) setInstallBox(true);
    notifyInstall();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    setInstallBox(false);
    notifyInstall();
  });
}

export function initInstallPrompt(): void {
  captureInstallPrompt();
  if (deferredPrompt && !installDismissed && !isAppInstalled()) setInstallBox(true);
}
