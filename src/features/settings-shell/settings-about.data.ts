export interface AboutFeatureCardItem {
  icon: string;
  titleKey: string;
  descKey: string;
}

export interface AboutLicenseItem {
  name?: string;
  nameKey?: string;
  badge: string;
  badgeClass: string;
  descKey: string;
  href?: string;
  linkLabel?: string;
  meta?: string;
}

export const ABOUT_CHIPS = ['about_chip_pwa', 'about_chip_offline', 'about_chip_no_ads', 'about_chip_oled'] as const;

export const ABOUT_FEATURES: readonly AboutFeatureCardItem[] = [
  { icon: '#icon-1', titleKey: 'about_feature1_title', descKey: 'about_feature1_desc' },
  { icon: '#icon-24', titleKey: 'about_feature2_title', descKey: 'about_feature2_desc' },
  { icon: '#icon-25', titleKey: 'about_feature3_title', descKey: 'about_feature3_desc' },
  { icon: '#icon-26', titleKey: 'about_feature4_title', descKey: 'about_feature4_desc' }
];

export const ABOUT_LICENSES: readonly AboutLicenseItem[] = [
  {
    name: 'idb-keyval',
    badge: 'Apache-2.0',
    badgeClass: 'badge-apache',
    descKey: 'about_license_idb_desc',
    href: 'https://github.com/nicedoc/idb-keyval',
    linkLabel: 'github.com/nicedoc/idb-keyval'
  },
  {
    name: 'Google Sans Flex & Code',
    badge: 'OFL-1.1',
    badgeClass: 'badge-ofl',
    descKey: 'about_license_google_sans_desc',
    href: 'https://fontsource.org/fonts/google-sans-flex',
    linkLabel: 'fontsource.org/fonts/google-sans-flex'
  },
  {
    name: 'Amiri & Amiri Quran',
    badge: 'OFL-1.1',
    badgeClass: 'badge-ofl',
    descKey: 'about_license_amiri_desc',
    href: 'https://fonts.google.com/specimen/Amiri',
    linkLabel: 'fonts.google.com/specimen/Amiri'
  },
  {
    name: 'Material Design 3 (M3)',
    badge: 'CC BY 4.0',
    badgeClass: 'badge-cc',
    descKey: 'about_license_m3_desc',
    href: 'https://m3.material.io',
    linkLabel: 'm3.material.io'
  },
  {
    name: 'Material Symbols & Icons',
    badge: 'Apache-2.0',
    badgeClass: 'badge-apache',
    descKey: 'about_license_symbols_desc',
    href: 'https://fonts.google.com/icons',
    linkLabel: 'fonts.google.com/icons'
  },
  {
    name: 'Lucide Icons',
    badge: 'ISC',
    badgeClass: 'badge-isc',
    descKey: 'about_license_lucide_desc',
    href: 'https://lucide.dev',
    linkLabel: 'lucide.dev'
  },
  {
    name: 'GitHub Octicons',
    badge: 'MIT',
    badgeClass: 'badge-mit',
    descKey: 'about_license_octicons_desc',
    href: 'https://github.com/primer/octicons',
    linkLabel: 'github.com/primer/octicons'
  },
  {
    name: 'Mechvibes Soundpack',
    badge: 'MIT',
    badgeClass: 'badge-mit',
    descKey: 'about_license_mechvibes_desc',
    href: 'https://github.com/hainguyents/mechvibes',
    linkLabel: 'github.com/hainguyents/mechvibes'
  },
  {
    name: 'Vite, Vitest & Playwright',
    badge: 'MIT / Apache',
    badgeClass: 'badge-mit',
    descKey: 'about_license_vite_vitest_desc',
    href: 'https://vitejs.dev',
    linkLabel: 'vitejs.dev & vitest.dev'
  },
  {
    nameKey: 'about_license_category_sources',
    badge: 'Sunnah Heritage',
    badgeClass: 'badge-heritage',
    descKey: 'about_license_hadith_desc',
    meta: 'Kementerian Agama RI & Kutubus Sittah'
  }
];
