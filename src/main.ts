import '@fontsource-variable/google-sans-flex';
import '@fontsource/google-sans-code/400.css';
import '@fontsource/google-sans-code/500.css';
import '@fontsource/google-sans-code/700.css';

import { dispatch, emitEvent } from './app/command-bus.js';
import { initFeatureRegistry, loadBootFeatures, scheduleIdlePreloads } from './app/feature-registry.js';
import { ports } from './app/ports.js';
import { applyTranslations } from './shared/i18n.js';
import { readQuarantinedState } from './shared/storage.js';
import { DEFAULT_STATE, loadState, updateState } from './shared/store.js';

const SEED_OVERRIDE_PROPS = [
  '--seed-hue',
  '--seed-chroma',
  '--radius-base',
  '--density',
  '--font-scale',
  '--motion-scale',
  '--arabic-font-base',
  '--arabic-font-size'
] as const;

export function isSafeModeUrl(search?: string): boolean {
  const query = search ?? (typeof window !== 'undefined' && window.location ? window.location.search : '');
  return new URLSearchParams(query).get('safe') === '1';
}

export function applySafeModeOverrides(doc?: Document): void {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (!targetDoc) return;
  if (targetDoc.documentElement) {
    targetDoc.documentElement.dataset.safeMode = '1';
    for (const prop of SEED_OVERRIDE_PROPS) {
      targetDoc.documentElement.style?.removeProperty?.(prop);
    }
  }
  targetDoc.body?.classList?.remove('oled-mode');
}

export async function offerQuarantineRecovery(hydrationFailed: boolean): Promise<boolean> {
  const backup = (await readQuarantinedState()) as { quarantinedAt?: number; payload?: unknown } | null;
  if (backup && backup.payload !== undefined) {
    dispatch('ui:show-modal', {
      title: 'Safe Mode Recovery',
      message: 'A quarantined state backup was found. Restore sanitized backup now or continue with safe defaults?',
      onYes: async () => {
        const { hydrateAndValidateState } = await import('./shared/store-migrate.js');
        const result = hydrateAndValidateState(backup.payload, DEFAULT_STATE as unknown as Record<string, unknown>);
        updateState(result.state, true);
        dispatch('settings:init-ui').catch(() => {});
        applySafeModeOverrides();
      }
    }).catch(() => {});
    return true;
  }
  if (hydrationFailed) {
    void ports.notify.toast('Safe Mode: state reset to defaults because storage hydration failed.');
  } else {
    void ports.notify.toast('Safe Mode active: custom theme overrides bypassed.');
  }
  return false;
}

initFeatureRegistry();
ports.system.captureInstallPrompt();

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', async () => {
    void import('./app/keyboard-shortcuts.js').then((m) => m.initKeyboardShortcuts());
    const safeMode = isSafeModeUrl();
    if (safeMode) applySafeModeOverrides(document);

    ports.system.initServiceWorker();
    ports.system.initInstallPrompt();

    let hydrationFailed = false;
    const slotsPromise = import('./app/slots.js');
    try {
      await loadState();
    } catch {
      hydrationFailed = true;
    }

    const staleQuoteCard = document.getElementById('quote-card') || document.querySelector('.quote-toggle-wrapper');
    if (staleQuoteCard) staleQuoteCard.remove();
    if (document.body?.classList.contains('stealth-mode')) {
      document.body.classList.remove('stealth-mode');
    }

    (await slotsPromise).mountShellSlots();
    await loadBootFeatures();

    applyTranslations();
    emitEvent('app:booted');

    if (safeMode) {
      applySafeModeOverrides(document);
      await offerQuarantineRecovery(hydrationFailed);
    } else {
      scheduleIdlePreloads();
    }

    ports.media.initAudioUnlock();
    ports.system.initWakeLockVisibility();
  });
}
