import type { TranslationBundle } from '../../shared/i18n.js';

export const UPDATER_I18N: TranslationBundle = {
  id: {
    update_hint_idle: 'Ketuk untuk periksa pembaruan',
    update_aria_label: 'Versi {version}. Periksa pembaruan aplikasi',
    update_status_checking: 'Memeriksa pembaruan...',
    update_status_latest: 'Sudah versi terbaru (v{version})',
    update_status_ready: 'Pembaruan siap{ver}. Ketuk untuk perbarui',
    update_modal_msg: 'Versi terbaru TasbihKu tersedia{ver}. Muat ulang sekarang untuk memperbarui?',
    update_status_offline: 'Anda sedang offline. Sambungkan internet untuk memeriksa pembaruan.',
    update_status_unsupported: 'Pemeriksaan pembaruan otomatis tidak tersedia di mode ini.',
    update_status_error: 'Gagal memeriksa pembaruan. Coba lagi nanti.',
    update_applying: 'Memasang pembaruan...'
  },
  en: {
    update_hint_idle: 'Tap to check for updates',
    update_aria_label: 'Version {version}. Check for app updates',
    update_status_checking: 'Checking for updates...',
    update_status_latest: 'Already up to date (v{version})',
    update_status_ready: 'Update ready{ver}. Tap to update',
    update_modal_msg: 'A new version of TasbihKu is available{ver}. Reload now to update?',
    update_status_offline: 'You are offline. Connect to check for updates.',
    update_status_unsupported: 'Automatic update check is unavailable in this mode.',
    update_status_error: 'Could not check for updates. Please try again.',
    update_applying: 'Applying update...'
  }
};
