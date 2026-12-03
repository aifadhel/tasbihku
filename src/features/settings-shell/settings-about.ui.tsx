import './settings-about.css';
import './settings-licenses.css';

import type { JSX } from 'preact';
import { registerSlot } from '../../app/slots.js';
import { APP_VERSION } from '../../app/version.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { showPage } from './router-nav.js';
import { ABOUT_CHIPS, ABOUT_FEATURES, ABOUT_LICENSES } from './settings-about.data.js';

function renderHeroTitle(raw: string): JSX.Element {
  const match = raw.match(/^(.*?)<span>(.*?)<\/span>(.*)$/);
  if (!match) return <>{raw}</>;
  return (
    <>
      {match[1]}
      <span>{match[2]}</span>
      {match[3]}
    </>
  );
}

export function SettingsAboutView(): JSX.Element {
  void stateSignals.language.value;
  const footerInfo = t('about_footer_info').replace(/&bull;/g, '•');

  return (
    <>
      <div class="top-bar" data-feature="settings-shell" data-part="about-header" style={{ justifyContent: 'center' }}>
        <h2 class="title-medium" style={{ textAlign: 'center', width: '100%' }}>
          {t('about_title')}
        </h2>
      </div>

      <div class="about-hero mt-2">
        <div class="about-hero-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-21" />
          </svg>
          {t('about_companion_badge')}
        </div>
        <h1 class="about-hero-title">{renderHeroTitle(t('about_hero_title'))}</h1>
        <p class="about-hero-subtitle">{t('about_hero_subtitle')}</p>

        <div class="about-hero-actions">
          <button type="button" class="about-btn-cta" onClick={() => showPage('page-dashboard')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-22" />
            </svg>
            <span>{t('about_open_app')}</span>
          </button>
          <a
            href="https://github.com/aifadhel/tasbihku"
            target="_blank"
            rel="noopener noreferrer"
            class="about-btn-secondary"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <use href="#icon-23" />
            </svg>
            <span>{t('about_github_repo')}</span>
          </a>
        </div>

        <div class="about-chips-row">
          {ABOUT_CHIPS.map((key) => (
            <span key={key} class="about-chip">
              {t(key)}
            </span>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 'var(--spacing-md)', textAlign: 'center' }}>
        <span class="label-large text-sub" style={{ display: 'block', marginBottom: '12px', textAlign: 'center' }}>
          {t('about_features_title')}
        </span>
      </div>

      <div class="about-features-grid">
        {ABOUT_FEATURES.map((card) => (
          <div key={card.titleKey} class="about-feature-card">
            <div class="about-feature-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <use href={card.icon} />
              </svg>
            </div>
            <div class="about-feature-body">
              <div class="about-feature-title">{t(card.titleKey)}</div>
              <div class="about-feature-desc">{t(card.descKey)}</div>
            </div>
          </div>
        ))}
      </div>

      <div class="about-licenses-section">
        <div style={{ marginBottom: 'var(--spacing-md)', textAlign: 'center' }}>
          <span class="label-large text-sub" style={{ display: 'block', marginBottom: '6px', textAlign: 'center' }}>
            {t('about_licenses_title')}
          </span>
          <p class="body-small text-sub" style={{ margin: '0 auto', maxWidth: '480px', opacity: 0.8 }}>
            {t('about_licenses_subtitle')}
          </p>
        </div>

        <div class="about-licenses-container" id="about-licenses-container">
          {ABOUT_LICENSES.map((item) => (
            <div key={item.name ?? item.nameKey} class="about-license-item">
              <div class="about-license-header">
                <span class="about-license-name">{item.name ?? (item.nameKey ? t(item.nameKey) : '')}</span>
                <span class={`about-license-badge ${item.badgeClass}`}>{item.badge}</span>
              </div>
              <p class="about-license-desc">{t(item.descKey)}</p>
              {item.href && item.linkLabel ? (
                <a href={item.href} target="_blank" rel="noopener noreferrer" class="about-license-link">
                  {item.linkLabel}
                </a>
              ) : (
                item.meta && <span class="about-license-meta">{item.meta}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div class="about-footer">
        <span class="about-version-badge" id="about-app-version">
          {`TasbihKu v${APP_VERSION}`}
        </span>
        <p class="body-small" style={{ margin: '4px 0 0 0', opacity: 0.7 }}>
          {footerInfo}
        </p>
      </div>
    </>
  );
}

let slotRegistered = false;

export function mountSettingsAbout(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('about-view', () => <SettingsAboutView />, 10);
}
