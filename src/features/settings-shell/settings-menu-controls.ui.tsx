import type { JSX } from 'preact';
import { setLanguage, t } from '../../shared/i18n.js';
import { arabicSliderPct } from './settings-shell.store.js';
import { updateArabicFontSize } from './theme-settings.js';

export interface ToggleRowProps {
  rowId?: string;
  inputId: string;
  labelId: string;
  titleKey: string;
  descKey: string;
  checked: boolean;
  visible?: boolean;
  onChange: (checked: boolean) => void;
}

export function MenuToggleRow({
  rowId,
  inputId,
  labelId,
  titleKey,
  descKey,
  checked,
  visible = true,
  onChange
}: ToggleRowProps): JSX.Element {
  return (
    <label id={rowId} class="menu-row menu-row--toggle" for={inputId} style={visible ? undefined : { display: 'none' }}>
      <span class="menu-row-copy">
        <span id={labelId} class="menu-row-title">
          {t(titleKey)}
        </span>
        <span class="menu-row-desc">{t(descKey)}</span>
      </span>
      <span class="switch">
        <input
          type="checkbox"
          id={inputId}
          checked={checked}
          aria-labelledby={labelId}
          onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)}
        />
        <span class="slider" />
      </span>
    </label>
  );
}

export function MenuLanguageRow({ lang }: { lang: 'id' | 'en' }): JSX.Element {
  return (
    <div id="language-setting-row" class="menu-row">
      <div class="menu-row-copy">
        <span id="language-label" class="menu-row-title">
          {t('setting_language')}
        </span>
        <span class="menu-row-desc">{t('setting_language_desc')}</span>
      </div>
      <fieldset class="m3-segmented-control" aria-labelledby="language-label">
        <button
          type="button"
          id="lang-btn-id"
          class={`m3-segment-pill${lang === 'id' ? ' active' : ''}`}
          aria-label="Bahasa Indonesia"
          aria-pressed={lang === 'id' ? 'true' : 'false'}
          onClick={() => setLanguage('id')}
        >
          ID
        </button>
        <button
          type="button"
          id="lang-btn-en"
          class={`m3-segment-pill${lang === 'en' ? ' active' : ''}`}
          aria-label="English"
          aria-pressed={lang === 'en' ? 'true' : 'false'}
          onClick={() => setLanguage('en')}
        >
          EN
        </button>
      </fieldset>
      <select
        id="select-language"
        value={lang}
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => setLanguage((e.currentTarget as HTMLSelectElement).value)}
      >
        <option value="id">{t('lang_id')}</option>
        <option value="en">{t('lang_en')}</option>
      </select>
    </div>
  );
}

export function MenuArabicSliderRow({ visible, fontSize }: { visible: boolean; fontSize: number }): JSX.Element {
  return (
    <div id="menu-item-arabic-size" class="menu-row menu-row--slider" style={visible ? undefined : { display: 'none' }}>
      <div class="menu-slider-head">
        <label for="slider-arabic-size" class="menu-row-title">
          {t('setting_arabic_size')}
        </label>
        <span id="arabic-size-label" class="menu-slider-value">
          {`${fontSize.toFixed(1)}rem`}
        </span>
      </div>
      <input
        type="range"
        id="slider-arabic-size"
        class="m3-slider"
        min={1.5}
        max={4.5}
        step={0.1}
        value={fontSize}
        aria-valuetext={`${fontSize.toFixed(1)}rem`}
        style={{ '--slider-pct': arabicSliderPct.value } as Record<string, string>}
        onInput={(e) => updateArabicFontSize((e.currentTarget as HTMLInputElement).value)}
      />
      <div class="menu-arabic-preview" aria-hidden="true">
        سُبْحَانَ اللَّهِ وَبِحَمْدِهِ
      </div>
      <span class="menu-row-desc">{t('setting_arabic_size_desc')}</span>
    </div>
  );
}
