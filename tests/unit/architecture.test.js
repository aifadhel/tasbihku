import fs from 'fs';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

import { t } from '../../src/shared/i18n.js';
import { DEFAULT_STATE, state } from '../../src/shared/store.js';

const ROOT = path.resolve(__dirname, '../..');
const readRel = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function readDirCss(dirRel) {
  const full = path.join(ROOT, dirRel);
  return fs.readdirSync(full).filter((f) => f.endsWith('.css')).map((f) => readRel(`${dirRel}/${f}`)).join('\n');
}

describe('Architecture & Regression Suite', () => {
  const indexHtml = readRel('index.html');
  const mainJs = readRel('src/main.ts');
  const stylesAll = `${readRel('style.css')}\n${readDirCss('src/styles')}`;

  it('keeps player top-bar excised and zero stealth-mode CSS/HTML/global leaks', () => {
    expect(indexHtml).not.toContain('toggleStealthMode');
    expect(indexHtml).not.toContain('toggleFullscreen');
    expect(indexHtml).not.toContain('id="icon-16"');
    expect(indexHtml).not.toContain('id="icon-17"');
    expect(stylesAll).not.toContain('.stealth-mode');
    expect(t('stealth_mode_aria')).toBe('stealth_mode_aria');
    expect(t('fullscreen_aria')).toBe('fullscreen_aria');
  });

  it('preserves docked viewport player markup, CSS, auto scrollTop, and precision tap wiring', () => {
    expect(indexHtml).toContain('id="page-player"');
    const playerUi = readRel('src/features/dzikir-guided/dzikir-guided.ui.tsx');
    const viewport = playerUi.split('id="player-scroll-viewport"')[1].split('id="player-bottom-bar"')[0];
    ['player-text-container', 'player-arabic', 'player-latin', 'player-translation', 'player-reference'].forEach((id) => {
      expect(viewport).toContain(`id="${id}"`);
    });
    const dock = playerUi.split('id="player-bottom-bar"')[1];
    ['player-progress', 'player-undo-btn', 'player-counter', 'player-target-display', 'player-main-btn'].forEach((id) => {
      expect(dock).toContain(`id="${id}"`);
    });

    const playerCss = readRel('src/features/dzikir-guided/dzikir-guided.css');
    expect(stylesAll).toContain('overscroll-behavior-y: contain');
    ['#page-player', '.player-scroll-viewport', '.player-bottom-bar', '.player-deck-tap-btn', '.player-deck-btn-undo'].forEach((cls) => {
      expect(playerCss).toContain(cls);
    });

    const readerCss = readRel('src/features/dzikir-guided/dzikir-player.css');
    const rule = (id) => readerCss.split(`${id} {`)[1]?.split('}')[0] ?? '';
    expect(rule('#player-arabic')).toContain('font-weight: 400;');
    expect(rule('#player-arabic')).toContain('color: var(--md-sys-color-tertiary);');
    expect(rule('#player-latin')).toContain('font-style: italic;');
    expect(rule('#player-latin')).toContain('font-weight: 500;');
    expect(rule('#player-translation')).toContain('font-style: normal;');
    expect(rule('#player-translation')).toContain('font-weight: 500;');
    expect(rule('#player-translation')).toContain('text-align: center;');
    expect(rule('#player-reference')).toContain('font-weight: 500;');
    expect(rule('#player-reference')).toContain('color: var(--md-sys-color-outline);');
    expect(rule('#player-reference')).toContain('text-align: center;');

    expect(playerUi).toContain('scrollViewport.scrollTop = 0');
    expect(playerUi).toContain('createPrecisionTapHandler');
    const playerLogic = readRel('src/features/dzikir-guided/dzikir-guided.logic.ts');
    const tasbihLogic = readRel('src/features/tasbih-counter/tasbih-counter.logic.ts');
    expect(playerLogic).not.toContain('lastPlayerTapTime');
    expect(tasbihLogic).not.toContain('TAP_DEBOUNCE_MS');
  });

  it('preserves dashboard reset dock, tasbih-counter contract cmds, and KeyR shortcut', async () => {
    expect(indexHtml).toContain('id="tasbih-counter-root"');
    const tasbihDock = readRel('src/features/tasbih-counter/tasbih-counter.dock.tsx');
    expect(tasbihDock).toContain('id="dashboard-reset-btn"');
    expect(tasbihDock).toContain('class="fab-container fab-action-dock"');
    expect(tasbihDock).toContain('class="fab-dock-balance-anchor"');
    expect(tasbihDock).toContain('handleDashboardReset');
    expect(tasbihDock).toContain('createPrecisionTapHandler');
    expect(tasbihDock).toContain('#icon-18');

    const tasbihCss = readRel('src/features/tasbih-counter/tasbih-counter.css');
    expect(tasbihCss).toContain('.fab-action-dock');
    expect(tasbihCss).toContain('.btn-reset-tonal');
    expect(tasbihCss).toContain('.fab-dock-balance-anchor');
    expect(stylesAll).toContain('--md-sys-color-secondary-container');

    const shortcutsTs = readRel('src/app/keyboard-shortcuts.ts');
    expect(shortcutsTs).toContain("e.code === 'KeyR'");
    expect(shortcutsTs).toContain("dispatch('tasbih:dashboard-reset')");
    expect(shortcutsTs).toContain('if (e.repeat) return;');
    expect(shortcutsTs).not.toContain('tasbih:double-tap');
  });

  it('keeps quote-card excised, prunes legacy quoteCollapsed, and removes stale DOM on boot', () => {
    ['id="quote-card"', 'id="quote-content"', 'id="quote-collapsed-msg"', 'toggleQuote()', 'id="icon-9"', '#icon-9'].forEach((s) => {
      expect(indexHtml).not.toContain(s);
    });
    ['.quote-toggle-wrapper', '.quote-card-m3', '.quote-box'].forEach((s) => {
      expect(stylesAll).not.toContain(s);
    });
    expect(mainJs).not.toContain('toggleQuote');
    expect(mainJs).toContain("document.getElementById('quote-card')");
    expect(mainJs).toContain('staleQuoteCard.remove()');

    expect(DEFAULT_STATE.quoteCollapsed).toBeUndefined();
    expect(state.quoteCollapsed).toBeUndefined();
    expect(readRel('src/shared/store-migrate.ts')).toContain('delete rawState.quoteCollapsed');
    expect(t('quote_default')).toBe('quote_default');
  });

  it('preserves About Open Source Licenses DOM and styles', () => {
    expect(indexHtml).toContain('id="page-about"');
    const aboutUi = `${readRel('src/features/settings-shell/settings-about.ui.tsx')}\n${readRel('src/features/settings-shell/settings-about.data.ts')}`;
    ['id="about-licenses-container"', 'about-licenses-section', 'idb-keyval', 'Google Sans Flex & Code', 'Amiri & Amiri Quran', 'Mechvibes Soundpack'].forEach((s) => {
      expect(aboutUi).toContain(s);
    });
    const aboutCss = readRel('src/features/settings-shell/settings-licenses.css');
    ['.about-licenses-container', '.about-license-item', '.badge-apache', '.badge-ofl', '.badge-mit'].forEach((cls) => {
      expect(aboutCss).toContain(cls);
    });
  });

  it('runs structural self-gates cleanly and removes inline HTML handlers', () => {
    expect(indexHtml).not.toMatch(/\son(click|change|input|keydown|submit)=/i);
    expect(indexHtml).not.toContain('<style>');
    expect(fs.existsSync(path.join(ROOT, 'src/core'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/hardware'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/ui'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'src/modules'))).toBe(false);
  });

  it('enforces stroke-free tonal surface hierarchy, OLED Apple dark gray ramp, and M3 switch/a11y exceptions', () => {
    const tokensCss = readRel('src/styles/tokens.css');
    ['#161817', '#1c1c1e', '#2c2c2e', '#3a3a3c', '#38383a', '#9ca8a1'].forEach((hex) => {
      expect(tokensCss).toContain(hex);
    });
    ['#0d1511', '#131f19', '#1b2b23', '#23362c'].forEach((hex) => {
      expect(tokensCss).not.toContain(hex);
    });

    const overridesCss = readRel('src/styles/overrides.css');
    expect(overridesCss).toContain('@layer overrides');
    expect(overridesCss).toContain('prefers-contrast: more');
    expect(overridesCss).toContain('forced-colors: active');

    const overlaysCss = readRel('src/styles/primitives-overlays.css');
    expect(overlaysCss).not.toContain('border: 1px solid var(--md-sys-color-outline-variant) !important');
    expect(overlaysCss).not.toContain('border: none !important');
    expect(overlaysCss).not.toContain('border-bottom: 2px solid transparent !important');

    const inputsCss = readRel('src/styles/primitives-inputs.css');
    expect(inputsCss).toContain('background-color: var(--md-sys-color-surface-bright)');
    expect(inputsCss).not.toContain('border: 2px solid var(--md-sys-color-outline)');
  });

  it('uses generic #app-modals-root, ordered <Slot> contributions, and <FeatureErrorBoundary> isolation', async () => {
    expect(indexHtml).toContain('id="app-modals-root"');
    for (const legacyRoot of [
      'tasbih-modals-root',
      'habits-modals-root',
      'dzikir-library-modals-root',
      'dzikir-share-modals-root',
      'dzikir-ai-modal-root',
      'settings-modal-root'
    ]) {
      expect(indexHtml).not.toContain(legacyRoot);
    }

    const { h, render } = await import('preact');
    const { createMiniDocument, createMiniDomNode } = await import('./preact-dom-shim.js');
    const origDoc = globalThis.document;
    globalThis.document = createMiniDocument();
    try {
      const { registerSlot, Slot } = await import('../../src/app/slots.js');
      const order = [];
      const u1 = registerSlot(
        'test-order-slot',
        () => {
          order.push('second');
          return h('span', null, 'second');
        },
        20
      );
      const u2 = registerSlot(
        'test-order-slot',
        () => {
          order.push('first');
          return h('span', null, 'first');
        },
        10
      );
      const host = createMiniDomNode(1, 'DIV');
      render(h(Slot, { name: 'test-order-slot' }), host);
      expect(order).toEqual(['first', 'second']);
      render(null, host);
      u1();
      u2();
    } finally {
      globalThis.document = origDoc;
    }
  });

  it('orders habits-detail and editor CSS overrides after base rules and keeps shared chips in primitives', () => {
    const detailCss = readRel('src/features/habits-ui/habits-detail.css');
    const baseIdx = detailCss.indexOf('.habit-detail-container {');
    const cqIdx = detailCss.indexOf('@container habit-detail (min-width: 600px)');
    expect(baseIdx).toBeGreaterThan(-1);
    expect(cqIdx).toBeGreaterThan(baseIdx);

    const controlsCss = readRel('src/styles/primitives-controls.css');
    expect(controlsCss).toContain('.m3-chip-action');
    expect(controlsCss).toContain('.m3-btn-action');

    const editorCss = readRel('src/features/dzikir-custom/dzikir-editor.css');
    expect(editorCss).toContain('.editor-ai-card');

    const customCss = readRel('src/features/dzikir-custom/dzikir-custom.css');
    expect(customCss).toContain('.custom-dzikir-empty-card');
    const cardTopRule = customCss.split('.custom-dzikir-card-top {')[1]?.split('}')[0] ?? '';
    expect(cardTopRule).not.toContain('overflow: hidden;');
    expect(cardTopRule).toContain('padding: 4px 2px;');
    const cardTitleRule = customCss.split('.custom-dzikir-title {')[1]?.split('}')[0] ?? '';
    expect(cardTitleRule).toContain('line-height: 1.38;');

    const containersCss = readRel('src/styles/primitives-containers.css');
    expect(containersCss).toContain('@container modal-viewport');
    expect(readRel('style.css')).toContain('primitives-containers.css');
  });

  it('wires OKLCH seed tokens in tokens.css with oklab mixes and zero hardcoded emerald rgba leaks', () => {
    const tokensCss = readRel('src/styles/tokens.css');
    expect(tokensCss).toContain('--arabic-font-size: calc(var(--arabic-font-base) * var(--font-scale));');
    expect(tokensCss).toContain('--md-sys-color-primary: oklch(0.84 var(--seed-chroma) var(--seed-hue));');
    expect(tokensCss).toContain('--md-sys-color-background: oklch(0.180 calc(var(--seed-chroma) * 0.24) var(--seed-hue));');
    expect(tokensCss).toContain(':root[data-app-mode="habit"]');
    expect(tokensCss).toContain('--seed-hue: 205;');
    expect(tokensCss).not.toContain('--color-toast-success-badge: #1e6b43;');
    expect(tokensCss).toContain('color-mix(in oklab,');
    expect(tokensCss).not.toContain('color-mix(in oklch,');

    const allCss = `${stylesAll}\n${readDirCss('src/features/settings-shell')}\n${readDirCss('src/features/tasbih-counter')}\n${readDirCss('src/features/habits-ui')}`;
    expect(allCss).not.toMatch(/140,\s*214,\s*181/);
  });

  it('enforces complete MD3 button primitives, oklab mixes, zero raw rgba in feature CSS, and zero undefined --md-sys tokens', () => {
    const controlsCss = readRel('src/styles/primitives-controls.css');
    [
      '.btn-filled',
      '.btn-tonal',
      '.btn-outlined',
      '.btn-text',
      '.btn-fab-extended',
      '--md-sys-state-hover-opacity',
      '--md-sys-state-focus-opacity',
      '--md-sys-state-pressed-opacity',
      'cursor: not-allowed'
    ].forEach((tok) => {
      expect(controlsCss).toContain(tok);
    });

    const featureDirs = ['settings-shell', 'tasbih-counter', 'habits-ui', 'dzikir-guided', 'dzikir-custom'];
    const allFeatureCss = featureDirs.map((d) => readDirCss(`src/features/${d}`)).join('\n');
    expect(allFeatureCss).not.toMatch(/\brgba\s*\(/i);

    const allSrcCss = `${stylesAll}\n${allFeatureCss}`;
    expect(allSrcCss).not.toMatch(/color-mix\(\s*in\s+srgb/i);

    const definedSysVars = new Set(Array.from(readRel('src/styles/tokens.css').matchAll(/(--md-sys-[a-z0-9-]+)\s*:/g), (m) => m[1]));
    const referencedSysVars = Array.from(allSrcCss.matchAll(/var\(\s*(--md-sys-[a-z0-9-]+)/g), (m) => m[1]);
    const undefinedSysVars = [...new Set(referencedSysVars)].filter((v) => !definedSysVars.has(v));
    expect(undefinedSysVars).toEqual([]);
  });

  it('keeps outer and inner corner radii concentric across dzikir receive and share button groups', () => {
    const receiveCss = readRel('src/features/dzikir-custom/dzikir-receive.css').replace(/\r\n/g, '\n');
    const shareCss = readRel('src/features/dzikir-custom/dzikir-share.css').replace(/\r\n/g, '\n');
    const outerRadius = 'calc(var(--shape-corner-sm) + var(--spacing-xs))';
    expect(receiveCss).toContain('.dzikir-recv-tabs');
    expect(receiveCss).toContain(`padding: var(--spacing-xs); border-radius: ${outerRadius};`);
    expect(receiveCss).toContain('border-radius: var(--shape-corner-sm);');
    for (const selector of ['.dzikir-share-opt-group', '.dzikir-share-scope']) {
      const rule = shareCss.split(`${selector} {`)[1]?.split('}')[0];
      expect(rule).toContain('padding: var(--spacing-xs);');
      expect(rule).toContain(`border-radius: ${outerRadius};`);
    }
    expect(shareCss).toContain('width: min(100%, 310px, calc(40dvh * 4 / 5));');
    expect(shareCss).toContain('width: min(100%, 240px, calc(42dvh * 9 / 16));');
  });

  it('enforces mobile M3 viewport meta, modal sheet primitives, #app inert sync, and responsive flex containment', () => {
    const html = readRel('index.html');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('interactive-widget=resizes-content');
    expect(html).toContain('<meta name="text-scale" content="scale">');
    expect(html).toContain('<main id="app">');

    const slotsTs = readRel('src/app/slots.tsx');
    expect(slotsTs).toContain('syncAppInert');
    expect(slotsTs).toContain('.inert = activeModalStack.length > 0 || pendingModalSwap');

    const containersCss = readRel('src/styles/primitives-containers.css');
    expect(containersCss).toContain('.m3-sheet-dialog');
    expect(containersCss).toContain('max-height: min(92dvh, calc(100dvh - env(safe-area-inset-top) - var(--spacing-sm)));');

    const habitsUiCss = readRel('src/features/habits-ui/habits-ui.css');
    expect(habitsUiCss).toContain('.habit-info-main');
    expect(habitsUiCss).toContain('min-width: 0;');

    const detailCss = readRel('src/features/habits-ui/habits-detail.css');
    expect(detailCss).toContain('@container habit-detail (min-width: 840px)');

    expect(readRel('src/features/habits-ui/habits-charts-heatmap.tsx')).not.toContain('#8cd6b5');
    expect(readRel('src/features/habits-ui/habits-charts-trends.tsx')).not.toContain('#8cd6b5');
  });

  it('enforces color-scheme dark, Tonal-First borderless tokens, semantic icons, and AA habit palette', () => {
    expect(indexHtml).toContain('<meta name="color-scheme" content="dark">');
    expect(indexHtml).not.toContain('id="icon-36"');
    expect(indexHtml).toContain('id="icon-37"');
    expect(indexHtml).toContain('id="m3-toast-container"');

    const tokensCss = readRel('src/styles/tokens.css');
    expect(tokensCss).toContain('color-scheme: dark;');
    expect(tokensCss).toContain('--md-sys-color-well-shadow');
    expect(tokensCss).not.toContain('--md-sys-color-control-border');
    expect(tokensCss).not.toContain('--md-sys-color-elevated-hairline');

    const layoutCss = readRel('src/styles/primitives-layout.css');
    const overlaysCss = readRel('src/styles/primitives-overlays.css');
    expect(layoutCss).not.toContain('border-bottom: 2px solid');
    expect(overlaysCss).not.toContain('border-bottom: 2px solid');

    const overridesCss = readRel('src/styles/overrides.css');
    expect(overridesCss).toContain('prefers-contrast: more');
    expect(overridesCss).toContain('forced-colors: active');

    expect(readRel('style.css')).toContain('primitives-inputs.css');
    expect(readRel('src/styles/primitives-containers.css')).toContain('.m3-sheet-dialog::before');
    expect(readRel('src/features/habits-ui/habits-modal-footer.ui.tsx')).not.toContain('#00897b');
    expect(readRel('src/features/habits-ui/habits-modal-footer.ui.tsx')).toContain('#4db6ac');
    expect(readRel('src/features/dzikir-guided/dzikir-guided.logic.ts')).toContain('cancelPlayerAutoSkip');
  });

  it('keeps stopwatch and timer completely excised and prunes legacy mode/timer state on load', () => {
    for (const removed of [
      'src/features/tasbih-counter/tasbih-counter.stopwatch.ts',
      'src/features/tasbih-counter/tasbih-counter.timers.ts',
      'src/features/tasbih-counter/tasbih-tabs.css',
      'src/features/tasbih-counter/tasbih-timers.css'
    ]) {
      expect(fs.existsSync(path.join(ROOT, removed))).toBe(false);
    }
    const tasbihUi = readRel('src/features/tasbih-counter/tasbih-counter.ui.tsx');
    const tasbihModals = readRel('src/features/tasbih-counter/tasbih-counter.modals.tsx');
    expect(tasbihUi).not.toContain('dashboard-mode-switcher');
    expect(tasbihUi).not.toContain('stopwatch-display-area');
    expect(tasbihUi).not.toContain('timer-display-area');
    expect(tasbihModals).not.toContain('time-input-modal');
    expect(DEFAULT_STATE.dashboardMode).toBeUndefined();
    expect(DEFAULT_STATE.stopwatch).toBeUndefined();
    expect(DEFAULT_STATE.timer).toBeUndefined();
    const migrateTs = readRel('src/shared/store-migrate.ts');
    expect(migrateTs).toContain('delete rawState.dashboardMode');
    expect(migrateTs).toContain('delete rawState.stopwatch');
    expect(migrateTs).toContain('delete rawState.timer');
  });
});
