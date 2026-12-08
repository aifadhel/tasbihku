import type { ComponentType, JSX } from 'preact';
import { useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';

export function CustomizerLauncher(): JSX.Element {
  void stateSignals.language.value;
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [Panel, setPanel] = useState<ComponentType | null>(null);

  const toggle = (): void => {
    const next = !open;
    setOpen(next);
    if (next && !Panel && !loading) {
      setLoading(true);
      setLoadFailed(false);
      import('./settings-customizer.ui.js')
        .then((m) => setPanel(() => m.SettingsCustomizerBody))
        .catch(() => setLoadFailed(true))
        .finally(() => setLoading(false));
    }
  };

  return (
    <section class="menu-section" aria-label={t('customizer_aria')}>
      <div class="menu-group">
        <button
          type="button"
          id="btn-toggle-customizer"
          class="menu-row menu-row--action"
          aria-expanded={open ? 'true' : 'false'}
          onClick={toggle}
        >
          <span class="menu-row-copy">
            <span class="menu-row-title">{t('customizer_entry_title')}</span>
            <span class="menu-row-desc">{t('customizer_entry_desc')}</span>
          </span>
          <svg
            class="menu-row-trailing-icon"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <use href="#icon-33" />
          </svg>
        </button>
      </div>
      {open && loading ? (
        <p class="customizer-load-status" role="status">
          {t('customizer_loading')}
        </p>
      ) : null}
      {open && loadFailed && !Panel ? (
        <p class="customizer-load-status customizer-load-status--error" role="alert">
          {t('customizer_load_error')}
        </p>
      ) : null}
      {open && Panel ? <Panel /> : null}
    </section>
  );
}
