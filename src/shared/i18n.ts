import { signal } from '@preact/signals-core';
import coreDict from './i18n-core.json';
import { state, updateState } from './store.js';

export type LocaleCode = 'id' | 'en';

export interface TranslationBundle {
  id?: Record<string, string>;
  en?: Record<string, string>;
}

const i18nVersion = signal(0);

export const translations: Record<LocaleCode, Record<string, string>> = {
  id: { ...coreDict.id },
  en: { ...coreDict.en }
};

export function registerTranslations(bundle?: TranslationBundle | null): void {
  if (!bundle) return;
  if (bundle.id) Object.assign(translations.id, bundle.id);
  if (bundle.en) Object.assign(translations.en, bundle.en);
  if (bundle.id || bundle.en) i18nVersion.value += 1;
}

export function getLanguage(): LocaleCode {
  return state.language === 'en' ? 'en' : 'id';
}

export function t(key: string, params: Record<string, string | number> = {}): string {
  void i18nVersion.value;
  const lang = getLanguage();
  const dict = translations[lang] ?? translations.id;
  let str = dict[key] ?? translations.id[key] ?? key;
  if (params && typeof params === 'object') {
    for (const [paramKey, val] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
    }
  }
  return str;
}

export function setLanguage(lang: string): void {
  if (lang !== 'id' && lang !== 'en') return;
  updateState({ language: lang }, true);
  i18nVersion.value += 1;
  applyTranslations();
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: lang } }));
  }
}

export function getLocalizedText(val: unknown, lang: LocaleCode = getLanguage()): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const text = obj[lang] ?? obj.id ?? obj.en ?? '';
    return text === '[object Object]' ? '' : String(text);
  }
  const str = String(val);
  return str === '[object Object]' ? '' : str;
}

export function applyTranslations(): void {
  if (typeof document === 'undefined') return;
  const lang = getLanguage();
  document.documentElement.lang = lang;

  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    // biome-ignore lint/performance/useDomNodeTextContent: preserves innerText compatibility for transitional DOM mocks
    if (key) el.innerText = t(key);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-html]')) {
    const key = el.getAttribute('data-i18n-html');
    if (key) el.innerHTML = t(key);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]')) {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-aria]')) {
    const key = el.getAttribute('data-i18n-aria');
    if (key) el.setAttribute('aria-label', t(key));
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  }

  const langSelect = document.getElementById('select-language') as HTMLSelectElement | null;
  if (langSelect && langSelect.value !== lang) langSelect.value = lang;

  const btnId = document.getElementById('lang-btn-id');
  const btnEn = document.getElementById('lang-btn-en');
  if (btnId && btnEn) {
    btnId.classList.toggle('active', lang === 'id');
    btnEn.classList.toggle('active', lang !== 'id');
    btnId.setAttribute('aria-pressed', lang === 'id' ? 'true' : 'false');
    btnEn.setAttribute('aria-pressed', lang !== 'id' ? 'true' : 'false');
  }
}
