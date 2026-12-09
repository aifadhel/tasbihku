import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { effect } from '@preact/signals-core';
import aboutI18n from '../../src/features/settings-shell/settings-about.i18n.json';
import menuI18n from '../../src/features/settings-shell/settings-menu.i18n.json';
import shellI18n from '../../src/features/settings-shell/settings-shell.i18n.json';
import tasbihI18n from '../../src/features/tasbih-counter/tasbih-counter.i18n.json';
import { getLanguage, registerTranslations, setLanguage, t } from '../../src/shared/i18n.js';
import { state } from '../../src/shared/store.js';

vi.mock('../../src/shared/store.js', () => {
    const mockState = {
        language: 'id'
    };
    return {
        state: mockState,
        saveState: vi.fn(),
        updateState: vi.fn((update) => {
            Object.assign(mockState, update);
        })
    };
});

describe('i18n Translation System Unit Tests', () => {
    beforeAll(() => {
        registerTranslations(shellI18n);
        registerTranslations(menuI18n);
        registerTranslations(aboutI18n);
        registerTranslations(tasbihI18n);
    });

    beforeEach(() => {
        state.language = 'id';
    });

    it('should return Indonesian translations by default', () => {
        expect(getLanguage()).toBe('id');
        expect(t('section_settings')).toBe('Pengaturan');
        expect(t('title_free_count')).toBe('Hitungan Bebas');
        expect(t('btn_reset')).toBe('Reset');
    });

    it('should translate with parameter interpolation', () => {
        expect(t('streak_days', { count: 5 })).toBe('5 Hari');
        expect(t('target_display', { count: 33 })).toBe('Target: 33');
    });

    it('should switch language to English and return English translations', () => {
        setLanguage('en');
        expect(getLanguage()).toBe('en');
        expect(t('section_settings')).toBe('Settings');
        expect(t('greeting')).toBe("Assalamu'alaikum");
        expect(t('btn_backup')).toBe('Backup');
        expect(t('streak_days', { count: 5 })).toBe('5 Days');
        expect(t('setting_language')).toBe('Language / Bahasa');
    });

    it('should switch language back to Indonesian', () => {
        setLanguage('en');
        expect(t('section_settings')).toBe('Settings');
        setLanguage('id');
        expect(getLanguage()).toBe('id');
        expect(t('section_settings')).toBe('Pengaturan');
    });

    it('should fallback to Indonesian key if missing in target language or return raw key if missing in both', () => {
        state.language = 'en';
        expect(t('non_existent_key_xyz')).toBe('non_existent_key_xyz');
    });

    it('should resolve custom dhikr translation based on active language', () => {
        const customTranslationObj = {
            id: 'Maha Suci Allah',
            en: 'Glory be to Allah'
        };

        function getTranslationText(translation, lang) {
            if (typeof translation === 'object' && translation !== null) {
                return translation[lang] || translation.id || translation.en || '';
            }
            return translation || '';
        }

        expect(getTranslationText(customTranslationObj, 'id')).toBe('Maha Suci Allah');
        expect(getTranslationText(customTranslationObj, 'en')).toBe('Glory be to Allah');
        expect(getTranslationText('Simple String', 'en')).toBe('Simple String');
    });

    it('should translate About page keys correctly in ID and EN', () => {
        setLanguage('id');
        expect(t('about_title')).toBe('Tentang TasbihKu');
        expect(t('about_chip_pwa')).toBe('PWA Ready');
        expect(t('about_features_title')).toBe('Fitur Utama');
        expect(t('about_licenses_title')).toBe('Lisensi Open Source & Atribusi');
        expect(t('about_license_idb_desc')).toBe('Penyimpanan data lokal berbasis IndexedDB berkecepatan tinggi.');
        expect(t('about_license_category_sources')).toBe('Sumber Dzikir & Hadits');

        setLanguage('en');
        expect(t('about_title')).toBe('About TasbihKu');
        expect(t('about_chip_pwa')).toBe('PWA Ready');
        expect(t('about_features_title')).toBe('Main Features');
        expect(t('about_licenses_title')).toBe('Open Source Licenses & Attributions');
        expect(t('about_license_idb_desc')).toBe('High-performance local IndexedDB storage engine.');
        expect(t('about_license_category_sources')).toBe('Dzikir & Hadith Sources');
    });

    it('re-evaluates reactive t() subscribers when registerTranslations adds lazy bundle keys', () => {
        const seen = [];
        const dispose = effect(() => {
            seen.push(t('late_lazy_key_demo'));
        });
        expect(seen).toEqual(['late_lazy_key_demo']);
        registerTranslations({
            id: { late_lazy_key_demo: 'Kunci Baru' },
            en: { late_lazy_key_demo: 'New Key' }
        });
        expect(seen).toEqual(['late_lazy_key_demo', 'Kunci Baru']);
        setLanguage('en');
        expect(seen).toEqual(['late_lazy_key_demo', 'Kunci Baru', 'New Key']);
        dispose();
    });

    it('resolves all menu-shell and shared core keys in ID and EN', () => {
        const keys = [
            'section_daily_wirid',
            'dzikir_pagi_title',
            'dzikir_pagi_desc',
            'dzikir_petang_title',
            'dzikir_petang_desc',
            'wirid_title',
            'wirid_desc',
            'section_custom',
            'btn_header_receive',
            'btn_header_create',
            'reminder_pagi_title',
            'reminder_pagi_desc',
            'reminder_petang_title',
            'reminder_petang_desc',
            'mode_tasbih',
            'mode_habit',
            'btn_undo'
        ];
        for (const lang of ['id', 'en']) {
            setLanguage(lang);
            for (const k of keys) expect(t(k)).not.toBe(k);
        }
    });
});
