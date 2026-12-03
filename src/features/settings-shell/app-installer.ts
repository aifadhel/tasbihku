import { ports } from '../../app/ports.js';
import { registerTranslations, t } from '../../shared/i18n.js';
import { showModal } from './router-nav.js';
import { installState } from './settings-shell.store.js';

registerTranslations({
  id: {
    install_modal_title: 'Install TasbihKu',
    install_guide_ios:
      'Buka tombol Bagikan (Share) di Safari, lalu pilih "Tambah ke Layar Utama" (Add to Home Screen).',
    install_guide_browser:
      'Browser belum menampilkan prompt otomatis. Buka menu browser lalu pilih "Install aplikasi" atau "Tambahkan ke layar utama" (ikon install di bilah alamat).',
    install_already_installed: 'TasbihKu sudah terpasang sebagai aplikasi.',
    install_started: 'Memasang TasbihKu...',
    install_cancelled: 'Pemasangan dibatalkan. Anda dapat memasang kapan saja dari menu Pengaturan.'
  },
  en: {
    install_modal_title: 'Install TasbihKu',
    install_guide_ios: 'Tap the Share button in Safari, then choose "Add to Home Screen".',
    install_guide_browser:
      'Your browser has not triggered the automatic prompt yet. Open the browser menu and select "Install app" or "Add to Home Screen" (or use the install icon in the address bar).',
    install_already_installed: 'TasbihKu is already installed as an app.',
    install_started: 'Installing TasbihKu...',
    install_cancelled: 'Installation cancelled. You can install anytime from Settings.'
  }
});

let bannerDismissed = false;

interface DeferredPromptLike {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

function isIosPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = String(navigator.userAgent || '');
  return /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && Number(navigator.maxTouchPoints || 0) > 1);
}

export function resetInstallerState(): void {
  bannerDismissed = false;
}

export function syncInstallUI(): void {
  const installed = ports.system.isAppInstalled();
  const hasPrompt = Boolean(ports.system.getDeferredInstallPrompt());
  installState.value = {
    rowVisible: !installed,
    bannerVisible: !installed && hasPrompt && !bannerDismissed
  };
}

export function dismissInstallPrompt(): void {
  bannerDismissed = true;
  ports.system.dismissInstallBanner();
  installState.value = { ...installState.value, bannerVisible: false };
}

export type InstallPromptResult =
  | { status: 'already-installed' }
  | { status: 'accepted' }
  | { status: 'dismissed' }
  | { status: 'fallback-modal'; platform: 'ios' | 'browser' };

export async function promptAppInstall(): Promise<InstallPromptResult> {
  if (ports.system.isAppInstalled()) {
    syncInstallUI();
    await ports.notify.toast(t('install_already_installed'));
    return { status: 'already-installed' };
  }

  const promptEvent = ports.system.getDeferredInstallPrompt() as DeferredPromptLike | null;
  if (promptEvent && typeof promptEvent.prompt === 'function') {
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      ports.system.clearDeferredInstallPrompt();
      if (choice?.outcome === 'accepted') {
        dismissInstallPrompt();
        syncInstallUI();
        await ports.notify.toast(t('install_started'));
        return { status: 'accepted' };
      }
      syncInstallUI();
      await ports.notify.toast(t('install_cancelled'));
      return { status: 'dismissed' };
    } catch (_) {
      ports.system.clearDeferredInstallPrompt();
      syncInstallUI();
    }
  }

  const platform = isIosPlatform() ? 'ios' : 'browser';
  showModal(
    t('install_modal_title'),
    t(platform === 'ios' ? 'install_guide_ios' : 'install_guide_browser'),
    null,
    true
  );
  return { status: 'fallback-modal', platform };
}
