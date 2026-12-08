import './settings-menu.css';
import './settings-update.css';

import type { JSX } from 'preact';
import { ports } from '../../app/ports.js';
import { registerSlot, Slot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { goBack, showPage } from './router-nav.js';
import { CustomizerLauncher } from './settings-customizer-entry.ui.js';
import { MenuArabicSliderRow, MenuLanguageRow, MenuToggleRow } from './settings-menu-controls.ui.js';
import { MenuTasbihSections } from './settings-menu-dzikir.ui.js';
import { MenuBottomSections } from './settings-menu-footer.ui.js';
import { vibrationSupported } from './settings-shell.store.js';
import { toggleOledMode, toggleSoundMode, toggleVibrationMode, updateVibrationInterval } from './theme-settings.js';

export function SettingsMenuView(): JSX.Element {
  const lang = stateSignals.language.value === 'en' ? 'en' : 'id';
  const isTasbih = (stateSignals.appMode.value || 'tasbih') === 'tasbih';
  const vibrationEnabled = Boolean(stateSignals.vibrationEnabled.value);
  const arabicFontSize = Number(stateSignals.arabicFontSize.value) || 2.5;

  return (
    <>
      <header class="top-bar" data-feature="settings-shell" data-part="menu-header">
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t('back_to_dashboard')}
          onClick={() => goBack('page-dashboard')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-10" />
          </svg>
        </button>
        <h1 id="menu-page-title">{t(isTasbih ? 'menu_title' : 'section_settings')}</h1>
        <div class="top-bar-spacer" aria-hidden="true" />
      </header>

      <MenuTasbihSections />

      <section class="menu-section" aria-labelledby="section-settings-heading">
        <h2 id="section-settings-heading" class="menu-section-title">
          {t('section_preferences')}
        </h2>

        <div class="menu-group">
          <MenuLanguageRow lang={lang} />
          <MenuToggleRow
            inputId="toggle-wakelock"
            labelId="wakelock-label"
            titleKey="setting_wakelock"
            descKey="setting_wakelock_desc"
            checked={Boolean(stateSignals.keepScreenOn.value)}
            onChange={(checked) => ports.system.toggleWakeLock(checked)}
          />
          <MenuToggleRow
            inputId="toggle-oled"
            labelId="oled-label"
            titleKey="setting_oled"
            descKey="setting_oled_desc"
            checked={Boolean(stateSignals.oledMode.value)}
            onChange={toggleOledMode}
          />
          <MenuToggleRow
            rowId="menu-item-sound"
            inputId="toggle-sound"
            labelId="sound-label"
            titleKey="setting_sound"
            descKey="setting_sound_desc"
            checked={Boolean(stateSignals.soundEnabled.value)}
            visible={isTasbih}
            onChange={toggleSoundMode}
          />
          <div id="sound-device-hint" class="menu-inline-hint" role="status" aria-live="polite" />
          <MenuToggleRow
            rowId="vibration-setting-row"
            inputId="toggle-vibration"
            labelId="vibration-label"
            titleKey="setting_vibration"
            descKey="setting_vibration_desc"
            checked={vibrationEnabled}
            visible={vibrationSupported.value}
            onChange={toggleVibrationMode}
          />

          <div
            id="vibration-interval-row"
            class="menu-row"
            style={vibrationSupported.value ? undefined : { display: 'none' }}
          >
            <label for="select-vibration-interval" class="menu-row-copy">
              <span id="vibration-interval-label" class="menu-row-title">
                {t('setting_vibration_interval')}
              </span>
              <span class="menu-row-desc">{t('setting_vibration_interval_desc')}</span>
            </label>
            <select
              id="select-vibration-interval"
              class="menu-select"
              value={String(stateSignals.vibrationInterval.value || 0)}
              disabled={!vibrationEnabled}
              onChange={(e) => updateVibrationInterval((e.currentTarget as HTMLSelectElement).value)}
            >
              <option value="0">{t('vib_off')}</option>
              <option value="33">{t('vib_33')}</option>
              <option value="99">{t('vib_99')}</option>
              <option value="100">{t('vib_100')}</option>
            </select>
          </div>

          <MenuArabicSliderRow visible={isTasbih} fontSize={arabicFontSize} />

          <button type="button" class="menu-row menu-row--action" onClick={() => showPage('page-stats')}>
            <span class="menu-row-copy">
              <span class="menu-row-title">{t('setting_stats')}</span>
              <span class="menu-row-desc">{t('setting_stats_desc')}</span>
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
      </section>

      <Slot name="settings-panel" />

      <MenuBottomSections />
    </>
  );
}

let slotRegistered = false;

export function mountSettingsMenu(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('page-shell', () => <SettingsMenuView />, 10);
  registerSlot('settings-panel', () => <CustomizerLauncher />, 10);
}
