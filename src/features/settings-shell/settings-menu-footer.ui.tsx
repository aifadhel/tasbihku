import type { JSX } from 'preact';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { promptAppInstall } from './app-installer.js';
import { checkForAppUpdate } from './app-updater.js';
import { exportData, importDataProcess, triggerImport } from './backup-routing.js';
import { installState, updaterState } from './settings-shell.store.js';
import { type ReminderKind, toggleDzikirReminder, updateDzikirReminderTime } from './theme-settings.js';

interface ReminderRowProps {
  kind: ReminderKind;
  enabled: boolean;
  time: string;
  titleKey: string;
  descKey: string;
  timeAria: string;
}

function ReminderRow({ kind, enabled, time, titleKey, descKey, timeAria }: ReminderRowProps): JSX.Element {
  const toggleId = `toggle-${kind}-reminder`;
  const labelId = `${kind}-reminder-label`;
  return (
    <div class="menu-row menu-row--reminder">
      <label class="menu-row-hit" for={toggleId}>
        <span id={labelId} class="menu-row-title">
          {t(titleKey)}
        </span>
        <span class="menu-row-desc">{t(descKey)}</span>
      </label>
      <div class="menu-row-trailing">
        <input
          type="time"
          id={`input-${kind}-reminder-time`}
          class="menu-time-input"
          value={time}
          style={{ display: enabled ? 'block' : 'none' }}
          aria-label={timeAria}
          onChange={(e) => updateDzikirReminderTime(kind, (e.currentTarget as HTMLInputElement).value)}
        />
        <label class="switch">
          <input
            type="checkbox"
            id={toggleId}
            checked={enabled}
            aria-labelledby={labelId}
            onChange={(e) => toggleDzikirReminder(kind, (e.currentTarget as HTMLInputElement).checked)}
          />
          <span class="slider" />
        </label>
      </div>
    </div>
  );
}

interface IconProps {
  href: string;
  size: number;
  cls?: string;
  fill?: string;
}

function FooterIcon({ href, size, cls, fill = 'currentColor' }: IconProps): JSX.Element {
  return (
    <svg class={cls} width={size} height={size} viewBox="0 0 24 24" fill={fill} aria-hidden="true">
      <use href={href} />
    </svg>
  );
}

export function MenuBottomSections(): JSX.Element {
  void stateSignals.language.value;
  const isTasbih = (stateSignals.appMode.value || 'tasbih') === 'tasbih';
  const pagiEnabled = Boolean(stateSignals.pagiReminderEnabled.value);
  const pagiTime = stateSignals.pagiReminderTime.value || '06:00';
  const petangEnabled = Boolean(stateSignals.petangReminderEnabled.value);
  const petangTime = stateSignals.petangReminderTime.value || '16:00';
  const installRowVisible = installState.value.rowVisible;
  const updater = updaterState.value;

  const statusCls = `footer-version-status${updater.tone === 'error' ? ' is-error' : ''}${
    updater.tone === 'ready' ? ' has-update' : ''
  }`;
  const btnCls = `footer-version-btn${updater.hasUpdate ? ' has-update' : ''}${updater.checking ? ' is-checking' : ''}`;

  return (
    <>
      <section
        id="menu-tasbih-reminders"
        class="menu-section"
        aria-labelledby="section-reminders-heading"
        style={{ display: isTasbih ? 'block' : 'none' }}
      >
        <span id="section-reminders-heading" class="menu-section-title">
          {t('section_reminders')}
        </span>
        <div class="menu-group">
          <ReminderRow
            kind="pagi"
            enabled={pagiEnabled}
            time={pagiTime}
            titleKey="reminder_pagi_title"
            descKey="reminder_pagi_desc"
            timeAria={t('time_pagi_aria')}
          />
          <ReminderRow
            kind="petang"
            enabled={petangEnabled}
            time={petangTime}
            titleKey="reminder_petang_title"
            descKey="reminder_petang_desc"
            timeAria={t('time_petang_aria')}
          />
        </div>
      </section>

      <section class="menu-section" aria-labelledby="section-data-heading">
        <span id="section-data-heading" class="menu-section-title">
          {t('section_data')}
        </span>
        <div class="menu-action-pair">
          <button type="button" class="menu-tile-btn" onClick={() => exportData()}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--md-sys-color-primary)" aria-hidden="true">
              <use href="#icon-13" />
            </svg>
            <span class="label-medium">{t('btn_backup')}</span>
          </button>
          <button type="button" class="menu-tile-btn" onClick={() => triggerImport()}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--md-sys-color-primary)" aria-hidden="true">
              <use href="#icon-14" />
            </svg>
            <span class="label-medium">{t('btn_restore')}</span>
          </button>
          <input
            type="file"
            id="import-file"
            hidden
            accept=".json"
            onChange={(e) => {
              const file = (e.currentTarget as HTMLInputElement).files?.[0];
              if (file) importDataProcess(file);
            }}
          />
        </div>
      </section>

      <section class="menu-section" aria-label={t('app_section_aria')}>
        <div class="menu-group">
          <button
            type="button"
            id="install-app-row"
            class="menu-row menu-row--action"
            style={{ display: installRowVisible ? 'flex' : 'none' }}
            onClick={() => void promptAppInstall()}
          >
            <span class="menu-row-copy">
              <span class="menu-row-title">{t('install_app')}</span>
              <span class="menu-row-desc">{t('install_desc')}</span>
            </span>
            <FooterIcon href="#icon-13" size={22} cls="menu-row-trailing-icon" fill="var(--md-sys-color-primary)" />
          </button>
          <a href="/about" target="_blank" rel="noopener noreferrer" class="menu-row menu-row--action">
            <span class="menu-row-copy">
              <span class="menu-row-title">{t('about_landing_title')}</span>
              <span class="menu-row-desc">{t('about_landing_desc')}</span>
            </span>
            <FooterIcon href="#icon-15" size={22} cls="menu-row-trailing-icon" />
          </a>
        </div>
      </section>

      <div class="footer-watermark">
        <button
          type="button"
          id="app-version"
          class={btnCls}
          disabled={updater.checking}
          aria-busy={updater.checking ? 'true' : 'false'}
          aria-label={updater.ariaLabel || t('check_update_aria')}
          onClick={() => void checkForAppUpdate()}
        >
          <FooterIcon href="#icon-18" size={14} cls="footer-version-icon" />
          <span id="app-version-text">{updater.versionText}</span>
        </button>
        <div id="app-version-status" class={statusCls} aria-live="polite">
          {updater.statusText}
        </div>
        <p class="footer-made-with">{t('made_with')}</p>
      </div>
    </>
  );
}
