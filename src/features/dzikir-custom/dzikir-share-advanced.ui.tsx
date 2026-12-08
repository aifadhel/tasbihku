import type { JSX } from 'preact';
import { t } from '../../shared/i18n.js';
import * as shareLogic from './dzikir-share.logic.js';
import type { ShareModalState } from './dzikir-share.store.js';
import { copyFullTextWithLink } from './dzikir-share-actions.js';

export function DzikirShareOpts({ share, busy }: { share: ShareModalState; busy: boolean }): JSX.Element {
  return (
    <div class="dzikir-share-opts">
      <fieldset class="dzikir-share-opt-group">
        <legend class="dzikir-sr-only">{t('share_format_label')}</legend>
        {(['feed', 'story', 'square'] as const).map((fmt) => (
          <button
            key={fmt}
            type="button"
            class="dzikir-share-pill"
            aria-pressed={share.format === fmt}
            disabled={busy}
            onClick={() => shareLogic.setShareCardFormat(fmt)}
          >
            {t(`share_format_${fmt}`)}
          </button>
        ))}
      </fieldset>
      <fieldset class="dzikir-share-opt-group">
        <legend class="dzikir-sr-only">{t('share_theme_label')}</legend>
        {(['emerald', 'parchment'] as const).map((th) => (
          <button
            key={th}
            type="button"
            class="dzikir-share-pill"
            aria-pressed={share.theme === th}
            disabled={busy}
            onClick={() => shareLogic.setShareCardTheme(th)}
          >
            {t(`share_theme_${th}`)}
          </button>
        ))}
      </fieldset>
      {share.hasLatin && (
        <button
          type="button"
          class="dzikir-share-pill"
          aria-pressed={share.showLatin}
          disabled={busy}
          onClick={() => shareLogic.toggleShareLatin()}
        >
          {t('share_latin_toggle')}
        </button>
      )}
    </div>
  );
}

export function DzikirShareAdvanced({
  share,
  canShareFiles,
  busy
}: {
  share: ShareModalState;
  canShareFiles: boolean;
  busy: boolean;
}): JSX.Element {
  return (
    <details class="dzikir-share-advanced">
      <summary>{t('share_advanced_toggle')}</summary>
      <div class="dzikir-share-adv-body">
        {canShareFiles && (
          <button
            type="button"
            class="btn btn-tonal dzikir-share-adv-dl"
            disabled={!share.cardBlob || busy}
            onClick={() => shareLogic.downloadShareCardPng()}
          >
            {t('btn_download_png')}
          </button>
        )}
        <button
          type="button"
          class="btn btn-tonal dzikir-share-adv-dl"
          disabled={!share.url || busy}
          onClick={() => void copyFullTextWithLink()}
        >
          {t('btn_copy_full_text_link')}
        </button>
        <label class="dzikir-share-field-label" for="share-link-input">
          {t('share_link_label')}
        </label>
        <div class="dzikir-share-link-row">
          <input
            id="share-link-input"
            type="text"
            readOnly
            value={share.url}
            onClick={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            class="btn btn-tonal dzikir-share-copy-btn"
            onClick={() => void shareLogic.copyShareLink()}
          >
            {t('btn_copy_link')}
          </button>
        </div>
        <label class="dzikir-share-field-label" for="share-code-input">
          {t('share_code_label')}
        </label>
        <textarea
          id="share-code-input"
          class="dzikir-share-code-area"
          readOnly
          rows={2}
          value={share.code}
          onClick={(e) => e.currentTarget.select()}
        />
        <button
          type="button"
          class="btn btn-text dzikir-share-text-btn"
          onClick={() => void shareLogic.copyShareCode()}
        >
          {t('btn_copy_code')}
        </button>
      </div>
    </details>
  );
}
