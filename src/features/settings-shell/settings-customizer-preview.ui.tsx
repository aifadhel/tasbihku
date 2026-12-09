import type { JSX } from 'preact';
import {
  type AppThemeMode,
  CUSTOMIZER_PRESET_SPECS,
  resolveModePreviewTokens,
  type ThemeProfileState
} from '../../shared/customizer-presets.js';
import { t } from '../../shared/i18n.js';

const MODES: readonly AppThemeMode[] = ['tasbih', 'habit'];
const SWATCHES = ['primary', 'container', 'secondary', 'surface'] as const;

export function CustomizerModeBar({
  editingMode,
  fullProfile,
  onSelect
}: {
  editingMode: AppThemeMode;
  fullProfile: ThemeProfileState | undefined;
  onSelect: (mode: AppThemeMode) => void;
}): JSX.Element {
  return (
    <fieldset class="customizer-mode-bar" aria-label={t('customizer_mode_label')}>
      {MODES.map((m) => {
        const mt = resolveModePreviewTokens(fullProfile, m);
        const dot = `oklch(0.84 ${mt.seedChroma} ${mt.seedHue})`;
        return (
          <button
            key={m}
            type="button"
            id={`customizer-mode-${m}`}
            class={`customizer-mode-tab${editingMode === m ? ' active' : ''}`}
            aria-pressed={editingMode === m ? 'true' : 'false'}
            onClick={() => onSelect(m)}
          >
            <span
              class="customizer-preset-swatch"
              style={{ '--preset-swatch': dot } as Record<string, string>}
              aria-hidden="true"
            />
            <span>{t(`customizer_mode_${m}`)}</span>
          </button>
        );
      })}
    </fieldset>
  );
}

export function CustomizerPresetGrid({
  matchedPreset,
  defaultPreset,
  isCustom,
  onPick
}: {
  matchedPreset: string | undefined;
  defaultPreset: string;
  isCustom: boolean;
  onPick: (id: string, isModeDefault: boolean) => void;
}): JSX.Element {
  return (
    <div>
      <div class="customizer-section-head">
        <span class="label-medium">{t('customizer_presets')}</span>
        {isCustom && <span class="customizer-badge">{t('customizer_custom_badge')}</span>}
      </div>
      <div class="customizer-presets-row">
        {CUSTOMIZER_PRESET_SPECS.map(({ id, key, swatch }) => {
          const isModeDefault = id === defaultPreset;
          return (
            <button
              key={id}
              type="button"
              class={`m3-chip-action customizer-preset-btn${matchedPreset === id ? ' active' : ''}`}
              aria-pressed={matchedPreset === id ? 'true' : 'false'}
              onClick={() => onPick(id, isModeDefault)}
            >
              <span
                class="customizer-preset-swatch"
                style={{ '--preset-swatch': swatch } as Record<string, string>}
                aria-hidden="true"
              />
              <span>{t(key)}</span>
              {isModeDefault && <span class="customizer-default-dot" title={t('customizer_default_tag')} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CustomizerPreview(): JSX.Element {
  return (
    <div class="customizer-preview-block">
      <span class="label-medium">{t('customizer_preview_label')}</span>
      <div class="customizer-preview-stage" aria-hidden="true">
        <div class="customizer-preview-mock">
          <span class="customizer-mock-btn">{t('customizer_preview_action')}</span>
          <span class="customizer-mock-pill">{t('customizer_preview_chip')}</span>
        </div>
        <div class="customizer-preview-strip">
          {SWATCHES.map((k) => (
            <span key={k} class={`customizer-swatch-tile customizer-swatch-tile--${k}`}>
              {t(`customizer_swatch_${k}`)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
