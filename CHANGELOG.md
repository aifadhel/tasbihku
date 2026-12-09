# TasbihKu WebApp — Changelog

All notable changes to the TasbihKu project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [tasbihku-v1.27.0] - 2026-12-09

### Added

- **Distinct Per-Mode Themes (`Tasbih = Emerald`, `Habit = Ocean`) ([src/styles/tokens.css](src/styles/tokens.css), [src/shared/customizer-presets.ts](src/shared/customizer-presets.ts), [src/features/settings-shell/theme-customizer.ts](src/features/settings-shell/theme-customizer.ts), [src/features/settings-shell/shell-modes.ts](src/features/settings-shell/shell-modes.ts)):** Added native `:root[data-app-mode="habit"]` Ocean seed defaults (`--seed-hue: 205`, `--seed-chroma: 0.09`, `--radius-base: 14px`) for instant zero-flash mode switching without eagerly loading Valibot, persisted independent per-mode theme profiles under `state.themeProfile.modes.{tasbih,habit}`, and migrated legacy flat `themeProfile` state cleanly to `modes.tasbih` in [src/shared/store-migrate.ts](src/shared/store-migrate.ts).
- **Curated Preset Library & Mode Switcher in Theme Customizer ([src/features/settings-shell/settings-customizer.ui.tsx](src/features/settings-shell/settings-customizer.ui.tsx), [src/features/settings-shell/settings-customizer-preview.ui.tsx](src/features/settings-shell/settings-customizer-preview.ui.tsx), [src/features/settings-shell/settings-customizer-css.ui.tsx](src/features/settings-shell/settings-customizer-css.ui.tsx)):** Added a Tasbih/Habit mode target switcher inside the Customizer (with live preview, mode color dots, preview notice, and automatic restore on close), expanded presets to 6 WCAG-AA-verified options (`Emerald`, `Ocean`, `Gold`, `Amethyst`, `Rose`, `Compact`), added a `Copy to <Other Mode>` action alongside mode-scoped `Reset <Mode>`, `Import`, and `Export`, and surfaced the active mode's theme pill on the collapsed `CustomizerLauncher` row.

### Changed

- **Theme Customizer UX, Visual Sliders & Accessibility ([src/features/settings-shell/settings-customizer.css](src/features/settings-shell/settings-customizer.css), [src/shared/schema-form.tsx](src/shared/schema-form.tsx), [src/shared/customizer.ts](src/shared/customizer.ts), [src/styles/primitives-layout.css](src/styles/primitives-layout.css)):** Added perceptual OKLCH hue spectrum and live chroma gradient tracks to color sliders, consolidated 6 sliders into 2 cleaner groups (`Theme Color`, `Layout & Motion`), added `aria-valuetext` and step-matched decimal formatting to `<SchemaForm>` sliders, wrapped Custom CSS (`@layer overrides`) inside a progressive-disclosure `<details>` container, upgraded the live palette preview with a mock interactive surface stage, and added smooth `.page` background transitions.
- **Tests ([tests/unit/schema-form.test.ts](tests/unit/schema-form.test.ts), [tests/unit/store-schema.test.ts](tests/unit/store-schema.test.ts), [tests/unit/architecture.test.js](tests/unit/architecture.test.js), [src/features/settings-shell/settings-smoke.test.ts](src/features/settings-shell/settings-smoke.test.ts)):** Expanded unit and architecture tests covering per-mode defaults, mode switching, legacy profile migration, 6-preset matching, `aria-valuetext`, copy/reset isolation, and OLED dynamic toast tokens.

### Fixed

- **OLED Mode Dynamic Toast Accents ([src/styles/tokens.css](src/styles/tokens.css)):** Removed hardcoded emerald `#1e6b43` / `#8cd6b5` toast overrides in `:root.oled-mode, body.oled-mode` so OLED success toasts follow the active mode's dynamic seed color (Emerald, Ocean, or custom) while preserving neutral Apple dark gray surfaces.
- **Customizer Tab Draft Race ([src/features/settings-shell/settings-customizer.ui.tsx](src/features/settings-shell/settings-customizer.ui.tsx)):** Synchronized Custom CSS draft reset directly inside mode-tab selection instead of an asynchronous `useEffect`, preventing rapid edits from being cleared on tab switch.

### Verification

- `npm run check`, `npm run typecheck`, Biome check (`src/ tests/unit/`, `162` files), `npm run deadcode`, `npm test` (`23` files / `134/134`), `npm run build`, `npm run size` (`index.js` `11.15 kB gz`, `settings-customizer.ui.js` `4.40 kB gz`), `npm run test:e2e` (`61/61`), and live Chromium mobile (`390x844`) & desktop (`800x800`) contrast/overflow audit (`10.0:1`–`14.52:1`, `0px` overflow, `0` console errors) verified cleanly on `tasbihku-v1.27.0`.

## [tasbihku-v1.26.1] - 2026-12-09

### Fixed

- **1:1 Precision Dhikr Tapping ([src/app/tap-precision.ts](src/app/tap-precision.ts), [src/features/tasbih-counter/tasbih-counter.dock.tsx](src/features/tasbih-counter/tasbih-counter.dock.tsx), [src/features/dzikir-guided/dzikir-guided.ui.tsx](src/features/dzikir-guided/dzikir-guided.ui.tsx)):** Replaced release-gated `onClick` counting on both `#dashboard-main-btn` and `#player-main-btn` with `createPrecisionTapHandler()`, counting immediately on `pointerdown` (supporting rapid bursts, overlapping two-thumb touch taps, micro-drift, and non-primary mouse filtering) while deterministically deduplicating trailing browser `click` events and preserving keyboard/screen-reader/programmatic `detail === 0` activation.
- **Removed Artificial 60 ms Drop-Prone Debounce & Touch Race ([src/features/tasbih-counter/tasbih-counter.logic.ts](src/features/tasbih-counter/tasbih-counter.logic.ts), [src/features/dzikir-guided/dzikir-guided.logic.ts](src/features/dzikir-guided/dzikir-guided.logic.ts), [src/app/keyboard-shortcuts.ts](src/app/keyboard-shortcuts.ts)):** Removed `TAP_DEBOUNCE_MS = 60`, `lastPlayerTapTime < 60`, the colliding `< 300ms` `onTouchStart` double-tap dispatch, and dead `tasbih:double-tap` command; added `if (e.repeat) return;` on `Space`/`Enter` keyboard shortcuts so held keys do not flood counts.

### Changed

- **Button Ergonomics & Zero-Reflow Pop Animation ([src/features/tasbih-counter/tasbih-counter.css](src/features/tasbih-counter/tasbih-counter.css), [src/features/dzikir-guided/dzikir-guided.css](src/features/dzikir-guided/dzikir-guided.css), [src/features/tasbih-counter/tasbih-counter.ui.tsx](src/features/tasbih-counter/tasbih-counter.ui.tsx)):** Added `touch-action: manipulation`, `-webkit-touch-callout: none`, `pointer-events: none` on button children, and `[data-pressed="1"]` active styling on both counting buttons; replaced synchronous `offsetWidth` reflow pop triggers with compositor-friendly Web Animations (`triggerTapPop`) respecting `prefers-reduced-motion`.
- **Tests ([tests/unit/tap-precision.test.ts](tests/unit/tap-precision.test.ts), [tests/unit/keyboard-shortcuts.test.ts](tests/unit/keyboard-shortcuts.test.ts), [tests/unit/architecture.test.js](tests/unit/architecture.test.js), [tests/e2e/mobile-tasbih-layout.spec.ts](tests/e2e/mobile-tasbih-layout.spec.ts), [tests/e2e/mobile-dzikir-layout.spec.ts](tests/e2e/mobile-dzikir-layout.spec.ts)):** Added unit and Chromium E2E regression tests covering rapid consecutive taps, overlapping two-thumb pointer presses, long-hold release deduplication, and `e.repeat` guards.

### Verification

- `npm run check`, `npm run typecheck`, Biome check on all touched/source/unit/E2E files, `npm run deadcode`, `npm test` (`23` files / `133/133`), `npm run build`, `npm run size`, and `npm run test:e2e` (`61/61`) verified cleanly on `tasbihku-v1.26.1`.

## [tasbihku-v1.26.0] - 2026-12-09

### Removed

- **Stopwatch & Countdown Timer Feature:** Completely removed Stopwatch and Timer from Tasbih Mode, including `src/features/tasbih-counter/{tasbih-counter.stopwatch.ts,tasbih-counter.timers.ts,tasbih-tabs.css,tasbih-timers.css}`, the `#dashboard-mode-switcher` segmented tab bar, `#time-input-modal`, `settings:switch-dashboard-mode`, `habits:notify-timer` (`triggerTimerNotification`), `handleTablistKeyboard()`, `#page-dashboard-timer` hash routing, `.timer-running` reduced-motion hook, unused `#icon-36` SVG symbol, and all stopwatch/timer i18n keys.
- **Legacy State Keys ([src/shared/state-defaults.ts](src/shared/state-defaults.ts), [src/shared/state.schema.ts](src/shared/state.schema.ts), [src/shared/storage.ts](src/shared/storage.ts), [src/shared/store-migrate.ts](src/shared/store-migrate.ts)):** Removed `dashboardMode`, `stopwatch`, and `timer` from `AppState`, `DEFAULT_STATE`, `PersistedStateSchema`, and `BOOT_PREF_KEYS`, while stripping legacy keys inside `migrateLoadedState()` so existing IndexedDB state and exported JSON backups migrate cleanly without quarantine.

### Added

- **Conditional Target Progress Track ([src/features/tasbih-counter/tasbih-counter.ui.tsx](src/features/tasbih-counter/tasbih-counter.ui.tsx), [src/features/tasbih-counter/tasbih-counter.store.ts](src/features/tasbih-counter/tasbih-counter.store.ts), [src/features/tasbih-counter/tasbih-stage.css](src/features/tasbih-counter/tasbih-stage.css)):** Added `freeTargetProgress` computed signal and a quiet `4px` tonal progress track with cycle indicator (`inCycle / target` and `· ×N` after completed cycles) shown only when `targetLimit > 0` and hidden completely when counting freely (`∞`).

### Changed

- **Focused Free Dhikr Counter Sanctuary ([src/features/tasbih-counter/tasbih-stage.css](src/features/tasbih-counter/tasbih-stage.css), [src/features/tasbih-counter/tasbih-counter.css](src/features/tasbih-counter/tasbih-counter.css), [src/features/tasbih-counter/tasbih-counter.dock.tsx](src/features/tasbih-counter/tasbih-counter.dock.tsx)):** Elevated `#free-counter` scale (`clamp(4rem, 14vw, 6.25rem)`) while preserving `100cqi` container-query clamping at `200%` text scaling, simplified `.tasbih-dash-shell` landscape (`height < 480px`) to a single-row 2-column grid, and regenerated [CODEMAP.md](CODEMAP.md) + updated [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Tests ([src/features/tasbih-counter/tasbih-counter.test.ts](src/features/tasbih-counter/tasbih-counter.test.ts), [tests/unit/architecture.test.js](tests/unit/architecture.test.js), [tests/unit/store-schema.test.ts](tests/unit/store-schema.test.ts), [tests/e2e/tasbih-modes.spec.js](tests/e2e/tasbih-modes.spec.js), [tests/e2e/mobile-tasbih-layout.spec.ts](tests/e2e/mobile-tasbih-layout.spec.ts)):** Updated unit and Playwright E2E coverage to assert Stopwatch/Timer excision, legacy migration parity, conditional target progress, `200%` scaling, and landscape ergonomics.

### Verification

- `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings --reporter=summary src/ tests/unit/ tests/e2e/tasbih-modes.spec.js tests/e2e/mobile-tasbih-layout.spec.ts`, `npm run deadcode`, `npm test` (`22` files / `128/128`), `npm run build`, `npm run size`, `npm run test:e2e` (`59/59`), and Chromium visual verification (Emerald/OLED/Landscape) verified cleanly on `tasbihku-v1.26.0`.

## [tasbihku-v1.25.2] - 2026-12-09

### Changed

- **Custom Dzikir Card Title Clipping Fix ([src/features/dzikir-custom/dzikir-custom.css](src/features/dzikir-custom/dzikir-custom.css)):** Removed `overflow: hidden` and replaced `padding: 0` with `padding: 4px 2px` on `.custom-dzikir-card-top`, and increased `.custom-dzikir-title` `line-height` from `1.3` to `1.38` so tall Latin ascenders (`D`, `K`, `d`, `h`, `H`, `b`) render without top-edge clipping while keeping `.custom-dzikir-card` bounds and button `>= 44px` tap targets intact.
- **Regression Tests ([tests/unit/architecture.test.js](tests/unit/architecture.test.js)):** Added CSS assertions locking `.custom-dzikir-card-top` (`!overflow: hidden`, `padding: 4px 2px`) and `.custom-dzikir-title` (`line-height: 1.38`).

### Verification

- `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings --reporter=summary package.json public/sw.js src/app/version.ts src/features/dzikir-custom`, `npm run deadcode`, `npm test`, `npm run build`, `npm run size`, and `npm run test:e2e` verified cleanly on `tasbihku-v1.25.2`.

## [tasbihku-v1.25.1] - 2026-12-09

### Changed

- **Dzikir Player Typography Alignment ([src/features/dzikir-guided/dzikir-player.css](src/features/dzikir-guided/dzikir-player.css)):** Aligned reader text styles with the *dhikr* sharing cards: explicit `#player-arabic` weight `400` / normal / `--md-sys-color-tertiary` / centered, `#player-latin` `italic` / weight `500` / `color-mix(in oklab, var(--md-sys-color-primary) 48%, var(--md-sys-color-on-surface-variant))` / centered, `#player-translation` upright (`normal`) / weight `500` / `--md-sys-color-on-surface-variant` / `text-align: center`, and `#player-reference` (dalil) normal / weight `500` / `--md-sys-color-outline` / centered.
- **Regression Tests ([tests/unit/architecture.test.js](tests/unit/architecture.test.js)):** Added CSS assertions locking `#player-arabic`, `#player-latin`, `#player-translation`, and `#player-reference` font style, weight, color token, and centered alignment.

### Verification

- `npm run check`, `npm run typecheck`, `npx biome check src/features/dzikir-guided`, `npm run deadcode`, `npm test`, `npm run build`, `npm run size`, and `npm run test:e2e` verified cleanly on `tasbihku-v1.25.1`.

## [tasbihku-v1.25.0] - 2026-12-08

### Changed

- **Tonal-First Design System ([index.html](index.html), [src/styles/tokens.css](src/styles/tokens.css), [src/styles/overrides.css](src/styles/overrides.css)):** Widened the dark-emerald OKLCH lightness ladder (`L=0.145` recessed wells to `L=0.388` secondary containers, ground `L=0.180` / `#0a140e`), raised OLED `surface-bright` (`#48484a`) for switch track separation, introduced `--md-sys-color-well-shadow` and `--md-sys-color-sheet-sheen`, and updated `@media (prefers-contrast: more)` and `@media (forced-colors: active)` selectors to cover all borderless tonal controls.
- **Borderless Shared Primitives ([src/styles/primitives-inputs.css](src/styles/primitives-inputs.css), [src/styles/primitives-controls.css](src/styles/primitives-controls.css), [src/styles/primitives-layout.css](src/styles/primitives-layout.css), [src/styles/primitives-overlays.css](src/styles/primitives-overlays.css), [src/styles/primitives-containers.css](src/styles/primitives-containers.css)):** Replaced hollow stroked switches with solid tonal capsule tracks and crisp circular thumbs (`8.71:1` off / `10.20:1` on), converted resting text inputs/selects/textareas into pure recessed tonal wells with focus rings on `:focus` / `:focus-visible`, removed `.top-bar` bottom rules and modal/sheet/card hairlines, lifted modal chip surfaces (`surface-container-highest`), and sealed the sticky bottom-sheet footer plane.
- **Tasbih Counter, Settings & Guided Dzikir ([src/features/tasbih-counter/](src/features/tasbih-counter/), [src/features/settings-shell/](src/features/settings-shell/), [src/features/dzikir-guided/](src/features/dzikir-guided/)):** Upgraded `.mode-switcher`, `.m3-segmented-tabs`, and `.m3-segmented-control` to recessed tracks with floating tonal capsules, unboxed the resting hero counter readout (`.tasbih-count-btn`), converted `.about-hero` and GitHub link ([src/features/settings-shell/settings-about.ui.tsx](src/features/settings-shell/settings-about.ui.tsx)) to borderless tonal surfaces/`.btn-tonal`, aligned `#0a140e` fallback metadata in [src/features/settings-shell/theme-settings.ts](src/features/settings-shell/theme-settings.ts), and replaced `.player-bottom-bar` top border with tonal elevation shadow.
- **Habits UI & Custom Dzikir ([src/features/habits-ui/](src/features/habits-ui/), [src/features/dzikir-custom/](src/features/dzikir-custom/)):** Converted habit day circles (scheduled, partial, skipped) and calendar picker cells (`other-month`, `today` dot indicator, `partial`) to borderless tonal planes, removed resting borders from filter chips, preset pills, empty cards, share pills, receive dropzone/select/actions, and editor inputs, converted the empty custom-dzikir Receive CTA to `.btn-tonal`, and made `.editor-save-wrap` edge-to-edge flush at `#page-editor` bottom.
- **Architecture Regression Tests ([tests/unit/architecture.test.js](tests/unit/architecture.test.js)):** Updated token, switch, input, and borderless tonal hierarchy assertions for `v1.25.0`.

### Removed

- Retired resting border variables `--md-sys-color-control-border`, `--md-sys-color-control-border-subtle`, and `--md-sys-color-elevated-hairline` from resting component styles across `src/styles/` and all 5 feature slices (preserving `:focus-visible`, `@media (prefers-contrast: more)`, `@media (forced-colors: active)`, live QR camera reticle corners, and transient drag-over cues).

### Verification

- `npm run check`, `npm run typecheck`, `npm run deadcode`, and Biome checks on all `104` touched/scoped files passed (`exit 0`).
- `npm test` (`vitest run src/ tests/unit/ --pool=forks`) passed all `127/127` tests across `22/22` suites.
- `npm run build` and `npm run size` passed (`11.29 kB` gzipped shell JS, `79.36 kB` gzipped shell CSS).
- `npm run test:e2e` passed all `66/66` Playwright tests; headless Chromium multi-viewport + dual-theme audit (`4` viewports x `2` themes, `64` view checks, `1,360` controls, `1,848` interactive targets, `2,070` text contrast samples) confirmed `0` resting borders, `0` text contrast fails, `0` under-44px targets, `0` overflows, `0` console errors, `3px solid` input focus ring, and `1px` border restoration under `prefers-contrast: more`.

## [tasbihku-v1.24.10] - 2026-12-08

### Added

- Shared mobile input and dialog primitives ([src/styles/primitives-inputs.css](src/styles/primitives-inputs.css)) for M3 Expressive switches, coarse-pointer sliders, inline selects, and SchemaForm layout, plus bottom-sheet swipe-dismiss gesture support ([src/app/sheet-gestures.ts](src/app/sheet-gestures.ts)).
- Modular UI sub-components for Tasbih mode tabs ([src/features/tasbih-counter/tasbih-counter.dock.tsx](src/features/tasbih-counter/tasbih-counter.dock.tsx)), Guided Dzikir player header ([src/features/dzikir-guided/dzikir-guided-header.ui.tsx](src/features/dzikir-guided/dzikir-guided-header.ui.tsx)), and customizer CSS overrides ([src/features/settings-shell/settings-customizer-css.ui.tsx](src/features/settings-shell/settings-customizer-css.ui.tsx)).
- Localized day-strip labels in `habits-dates.ts` (`id`/`en`) and regression unit specs across [tests/unit/architecture.test.js](tests/unit/architecture.test.js), [tests/unit/keyboard-shortcuts.test.ts](tests/unit/keyboard-shortcuts.test.ts), [src/features/habits-core/habits-dates.test.ts](src/features/habits-core/habits-dates.test.ts), [src/features/dzikir-guided/dzikir-guided.test.ts](src/features/dzikir-guided/dzikir-guided.test.ts), and [src/features/settings-shell/router-nav.test.ts](src/features/settings-shell/router-nav.test.ts).

### Changed

- **Shell & Design Tokens ([index.html](index.html), [style.css](style.css), [src/styles/tokens.css](src/styles/tokens.css), [src/styles/overrides.css](src/styles/overrides.css)):** Declared `color-scheme: dark` for native OS controls, introduced WCAG 1.4.11 `--md-sys-color-control-border` (`>= 3:1`) and OLED surface hairlines/dim tokens, refined M3 focus halos and scrollbar fallbacks, and updated `forced-colors: active` and `prefers-contrast: more` rules.
- **Settings, Shell Switcher & Customizer ([src/features/settings-shell/](src/features/settings-shell/)):** Consolidated `#username-input` (without bottom underline, balanced `44px` hit target, compact header/mode-switcher vertical rhythm) and `#app-mode-switcher` styles into `settings-shell.css`, swapped the habit settings trigger icon to gear (`#icon-37`), introduced non-duplicate `"Preferensi"` / `"Preferences"` section headings (`<h1>` / `<h2>`), gated customizer mutations behind Safe Mode, hid unsupported `#vibration-interval-row`, and added Blob download toast + `onerror` handling in [src/features/settings-shell/backup-routing.ts](src/features/settings-shell/backup-routing.ts).
- **Tasbih Counter, Guided Dzikir & Custom Dzikir:** Replaced placeholder tab icons with semantic domain symbols (`#icon-1`, `#icon-20`, `#icon-36`), aligned `.m3-segmented-tabs` outer corner radii and landscape `<480px` timer/preset spacing, raised `.arabic-text` responsive cap with landscape `1.85` line-height, centered tablet `.player-controls-deck`, upgraded Custom Dzikir editor fields to multi-line `<textarea>` + buffered numeric targets + WCAG 1.4.11 `.editor-select` border (`--md-sys-color-control-border`), added library empty-search state, and capped landscape camera height (`44dvh`).
- **Habits UI & Charts ([src/features/habits-ui/](src/features/habits-ui/)):** Mapped `#00897b` to `#4db6ac` via `safeHabitColor()` for AA contrast, replaced floating/clipping day-strip widths and fixed `@font200` bubble sizing with `min(2.125rem, 42px)` circles and `overflow-x: clip` cards, made `<ScoreTrendChart>` canvas fluid with `role="img"` / `aria-label` and skip-safe scoring, added keyboard reordering + scroll-slop threshold (`8px`) in [src/features/habits-ui/habits-drag.ts](src/features/habits-ui/habits-drag.ts), and buffered numeric schedule/log modal inputs.

### Fixed

- Fixed modal stack inert synchronization and sheet gesture cleanup in [src/app/slots.tsx](src/app/slots.tsx) and [src/app/modal-focus.ts](src/app/modal-focus.ts), switched document `touchstart` listener to `{ passive: true }`, excluded `#player-scroll-viewport` from blocking player swipe-undo while preventing duplicate `Arrow` tab skips in [src/app/keyboard-shortcuts.ts](src/app/keyboard-shortcuts.ts), and restored `internalHistoryStack` on Forward `popstate` in [src/features/settings-shell/router-nav.ts](src/features/settings-shell/router-nav.ts).
- Cleared pending auto-skip timers in `playerUndo()` and Back navigation ([src/features/dzikir-guided/dzikir-guided.logic.ts](src/features/dzikir-guided/dzikir-guided.logic.ts)), disabled `.player-reset-btn` when count/page are zero, and eliminated `label.menu-row-hit` double-labeling ([src/features/settings-shell/settings-menu-footer.ui.tsx](src/features/settings-shell/settings-menu-footer.ui.tsx)).

### Verification

- `node scripts/check.mjs`, `npm run typecheck`, `npm run deadcode`, and Biome checks on touched files passed (`exit 0`).
- `npx vitest run src/ tests/unit/ --pool=forks` passed all `127/127` tests across `22/22` suites.
- `npm run build` and `npm run size` passed (`11.29 kB` gzipped shell JS, `79.32 kB` gzipped shell CSS).
- `npx playwright test --workers=1` passed all `66/66` E2E tests; post-edit live multi-viewport Chromium telemetry (`8` viewports x `2` themes = `16` profiles, `416` states) verified `0` console errors, `0` text contrast failures, `0` under-44px targets, `0` unintentional collisions, `0` clipping issues, and `0` card/viewport overflows.

## [tasbihku-v1.24.9] - 2026-12-07

### Changed

- Kept the Tasbih action in reach in short landscape and sized numeric readouts to show complete values. The timer fields now have room for enlarged digits.
- Kept Receive and Share actions visible while their previews scroll on supported window heights. Compact share controls and archive actions use the 48 px touch target.
- Let habit filters scroll at their full label width. Archived names and descriptions wrap so users can recognize an item before restoring or deleting it.
- Reflowed language controls, theme swatches, About features, and license labels for enlarged text.

### Fixed

- Player swipes respect modal boundaries. Browser Forward to a dismissed dialog keeps the owning page, and the Habit dashboard names its Settings control.
- Reverse Tab navigation and the editor's Add Page action reveal focused controls below sticky headers. Checked and unchecked switches are visible in forced colors.
- Passive notifications pass touch input through to the active sheet. The guided player reserves more height for the reading pane in short windows.

### Verification

- `npm run check`, `npm run typecheck`, and `npm run deadcode` passed in the working tree. `npm run lint` passed all 165 files in a verification copy with LF line endings for six existing Windows files.
- `npm test` passed all 123 tests across 22 suites.
- `npm run build` and `npm run size` passed. The build reported 11.29 kB of gzipped shell JavaScript and 77.82 kB of gzipped shell CSS.
- `node node_modules/playwright/cli.js test --workers=2` passed all 66 Chromium tests, including 19 new mobile regressions and the existing QR and sharing tests. The mobile checks covered 320 px portrait, short landscape, tablet widths, 200% text, forced colors, and touch delivery.

## [tasbihku-v1.24.8] - 2026-12-07

### Added

- Added touch and keyboard controls for reordering habits within a routine, with an announced position.
- Added a compact date picker when the habit calendar lacks room for 48 px day targets.

### Changed

- Made the app width and gutters fluid, added visible dashboard mode labels, and updated shared Material 3 type roles, touch targets, and field boundaries.
- Kept Dzikir editor Save and Share actions within reach on compact phones. Revealed newly added pages and simplified scrolling in Library, AI, Receive, and Share.
- Made habit scheduling controls wrap, moved full habit names and descriptions into the detail body, and set initial focus to the Add Habit heading.

### Fixed

- Browser Back now releases the dashboard after the last dialog closes. Nested dialogs contain keyboard focus and restore it to the invoking control.
- Long imported Dzikir text wraps in Receive and the reader. Arabic passages identify their language and direction.

### Verification

- `npm run check`, `npm run typecheck`, and `npm run deadcode` passed. `npm run lint` passed in the LF verification copy across 162 files.
- `npm test` passed all 123 tests across 22 suites. The Settings theme rehydration test failed once at its fixed wait and passed on rerun.
- `npm run build` and `npm run size` passed. The production shell measured 11.29 kB gzip for JavaScript and 77.75 kB gzip for CSS.
- `node node_modules/playwright/cli.js test --workers=2` passed all 47 Chromium tests, including 12 mobile regressions and compressed QR imports for Feed, Story, and Square share cards.

## [tasbihku-v1.24.7] - 2026-12-06

### Changed

- **Shell Viewport, Safe Areas & Modal Bottom Sheets ([index.html](index.html), [src/app/slots.tsx](src/app/slots.tsx), [src/styles/tokens.css](src/styles/tokens.css), [src/styles/reset.css](src/styles/reset.css), [src/styles/primitives-layout.css](src/styles/primitives-layout.css), [src/styles/primitives-containers.css](src/styles/primitives-containers.css), [src/styles/primitives-overlays.css](src/styles/primitives-overlays.css)):** Added `viewport-fit=cover` + `interactive-widget=resizes-content` + `<meta name="text-scale" content="scale">`, promoted `<main id="app">` with `inert` background locking synced to `activeModalStack` in `src/app/slots.tsx`, standardized M3 `--page-gutter` (`16dp` `<600px`, `24dp` `>=600px`) with safe-area padding and sticky top app bars, introduced mobile bottom-sheet dialog primitive `.m3-sheet-dialog` with drag handle and sticky footer bar on `<600px`, and raised bottom snackbars clear of Tasbih/Player control decks.
- **Dashboard Header, Segmented Tabs & Landscape Tasbih ([src/features/settings-shell/settings-shell.ui.tsx](src/features/settings-shell/settings-shell.ui.tsx), [src/features/tasbih-counter/](src/features/tasbih-counter/tasbih-timers.css)):** Fixed `320px` `#app-mode-switcher` clipping via `flex-shrink: 0` + `min-width: 0` greeting column, prevented segmented-tab ellipsis truncation on `320px–375px`, tightened short-screen (`max-height: 620px`) Timer vertical rhythm, and added a 2-column landscape grid (`max-height: 480px and orientation: landscape`) keeping the counter and `Tap` FAB completely above the fold on `667x375`.
- **Settings Menu, Customizer & About Layouts ([src/features/settings-shell/settings-menu.css](src/features/settings-shell/settings-menu.css), [src/features/settings-shell/settings-customizer.ui.tsx](src/features/settings-shell/settings-customizer.ui.tsx), [src/features/settings-shell/settings-about.css](src/features/settings-shell/settings-about.css), [src/features/settings-shell/settings-licenses.css](src/features/settings-shell/settings-licenses.css)):** Aligned `#page-menu` and `#page-about` to `--page-gutter` sticky headers, wrapped reminder time-input rows cleanly `<400px` so titles never squeeze, replaced `hidden` on customizer JSON file input with `.sr-only` + focus ring, updated license grid `minmax(min(100%, 260px), 1fr)` to prevent `320px` overflow, and balanced mobile Hero CTAs.
- **Guided Player, Custom Editor & Dzikir Sheets ([src/features/dzikir-guided/dzikir-guided.css](src/features/dzikir-guided/dzikir-guided.css), [src/features/dzikir-custom/](src/features/dzikir-custom/dzikir-share.css)):** Added viewport-safe Arabic reading clamp + landscape player compactness, sticky `#page-editor` top bar and responsive translation selectors, bordered pill chip styling on standalone Share `Latin` toggle, `aria-label` on `#receive-append-target`, and `.m3-sheet-dialog` mobile bottom-sheet framing for AI, Library, Custom Azkar, Share, and Receive modals.
- **Habits Cards, Touch Drag, Detail Analytics & Habit Sheets ([src/features/habits-ui/](src/features/habits-ui/habits-ui.css)):** Fixed `.habit-details` / `.habit-info-main` `min-width: 0` ellipsis truncation, upgraded `.habit-drag-handle` to `44x44` with `touch-action: none` and tokenized clone styling, omitted empty `#habit-filter-container` spacing when zero tags exist, fixed `#habit-detail-modal` header flex sizing and moved 2-column analytics grid to `@container habit-detail (min-width: 720px)`, tokenized chart colors with `ResizeObserver` redraw, and converted `#habit-modal` / `#habit-log-modal` into mobile `.m3-sheet-dialog` sheets.

### Verification

- Added mobile/M3 regression assertions in [tests/unit/architecture.test.js](tests/unit/architecture.test.js); `npm test` passed `22` files (`123/123` tests).
- Passed `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings --reporter=summary src/ tests/unit/` (`155` files), `npm run deadcode`, `npm run build` (`index.js` `11.29 kB` gz, `index.css` `77.67 kB` gz), `npm run size`, `35/35` Playwright E2E tests (`--workers=1` via port `3099`), and `133` multi-viewport live Chromium audit views (`0` horizontal overflow, `0` truncated tabs, `0` clipped controls).

## [tasbihku-v1.24.6] - 2026-12-05

### Fixed

- **Modal & Router History Synchronization ([src/app/slots.tsx](src/app/slots.tsx), [src/features/settings-shell/router-nav.ts](src/features/settings-shell/router-nav.ts)):** Tracked programmatic modal `history.back()` traversals (`pendingModalBackCount`, `consumePendingModalBack()`) so asynchronous `popstate` events from closing a modal via UI actions no longer pop `internalHistoryStack` or dismiss subsequent modals.
- **Modal Chaining & Post-Modal `goBack()` ([src/app/slots.tsx](src/app/slots.tsx), [src/features/settings-shell/router-nav.ts](src/features/settings-shell/router-nav.ts)):** Swapped `modal-overlay` via `swapModal()` + `commitPendingModalSwap()` inside `confirmActiveModal()` and `closeModal()` when callbacks run, and consumed pending modal swaps (`consumePendingModalSwap()`) in `showPage()` / empty-stack `goBack()`, eliminating the `history.back()` + `pushState()`/`replaceState()` collision in `confirmRestoreGuided()` and `saveEditorSession()`.

### Verification

- Added 4 regression tests in [src/features/settings-shell/router-nav.test.ts](src/features/settings-shell/router-nav.test.ts); `npm test` passed all 122 tests across 22 suites.
- `npx playwright test --workers=1` passed all 35 E2E tests (including `tests/e2e/habits-ui.spec.js:274` and `tests/e2e/tasbih-modes.spec.js:150`).
- `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings --reporter=summary src/ tests/unit/` (`155` files), `npm run deadcode`, `npm run build`, and `npm run size` all exited `0`.

## [tasbihku-v1.24.5] - 2026-12-05

### Changed

- Gave 4:5 Feed exports larger titles and upright translations. Balanced the 9:16 Story composition inside the existing overlay-safe bounds. Tightened the 1:1 Square header and body spacing to give the Arabic more room.
- Simplified the manuscript frame in Emerald and Parchment and moved the scan instructions into an inset footer. QR exports use whole-pixel modules and preserve the four-module quiet zone.
- Centered text using its measured ink bounds and fitted ellipses within the text width on dense cards.

### Verification

- `node scripts/check.mjs --feature dzikir-custom` passed.
- `npx playwright test tests/e2e/dhikr-sharing.spec.ts tests/e2e/dhikr-card-layout.spec.ts` passed all 15 tests. The new cases verified PNG geometry, Story margins, and imports from 360 px concise and 540 px dense JPEGs at all three ratios.
- `npm run check`, `npm run typecheck`, `npm run deadcode`, and `npm run build && npm run size` passed. `npm test` passed all 118 tests in 22 suites.
- `npx biome check src/ tests/unit/ tests/e2e/dhikr-card-layout.spec.ts --error-on-warnings` passed across 156 files. Full lint flags existing CRLF line endings in the original sharing spec.

## [tasbihku-v1.24.4] - 2026-12-05

- **Highlight:** Refined *dhikr* sharing card geometry across `4:5` Feed (`1080x1350`), `9:16` Story/Status (`1080x1920`), and new `1:1` Square (`1080x1080`), with upgraded Islamic manuscript (*Tazhib*) visual hierarchy tuned for social media feeds and platform UI safe zones.

### Card Architecture & Multi-Ratio Safe Zones
- **Vector Ornaments & Parametric Presets (`src/features/dzikir-custom/{dzikir-card-ornaments.ts,dzikir-card-presets.ts}`):** Extracted reusable vector primitives and introduced an authentic 8-point *Rub el Hizb* rosette medallion (`drawRubElHizb`, `drawOrnamentDivider`) and parameterized `drawRectCorners`; replaced ad-hoc padding with box-modeled `CardGeometry` (`matteInset`, `cardX/Y/W/H/Radius`, `padX`, `contentWidth`, `heroPreset`, `qrMaxSide: 440`):
  - **`4:5` Feed (`1080x1350`):** Centers title, badge, calligraphy, and QR plate inside `x=120..960` so Instagram `3:4` profile grid horizontal crops (`~34-48 px` outer matte edges) clip zero essential content.
  - **`9:16` Story (`1080x1920`):** Elevates the floating manuscript card into the Story/WhatsApp Status safe zone (`y=248..1628`, keeping `248 px` top and `292 px` bottom margins free of profile headers and reply bars), accented by outer passe-partout corner brackets.
  - **`1:1` Square (`1080x1080`):** Balanced compact canvas (`contentWidth: 856`) for square chat thumbnails, X/Threads, and Telegram.
- **Palettes & Adaptive Hero Typography (`src/features/dzikir-custom/{dzikir-card-layout.ts,dzikir-share-card.ts,dzikir-card-footer.ts}`):** Deepened outer matte vs. elevated manuscript panel figure-ground contrast across Emerald (`#08110c` / `#0f2018`) and Parchment (`#e2d7be` / `#f6f1e4`), verified WCAG AA (`6.32:1`–`14.53:1` across 15 ink/surface pairs); extended `computeCardTypography` with optional `CardLayoutOptions` (`heroPreset` up to `92 px` Story / `84 px` Feed on concise *dhikr* while keeping 2-arg legacy `72 px` behavior intact); replaced header capsule repetition with chamfered `10 px` counter badges, 2-step title fit (`29 px -> 26 px`), and a clean footer dock separator seam (`qrMaxSide: 440`, `pad: 10`).

### Share Studio UI & Verification
- **Square Format & Truncation Polish (`src/features/dzikir-custom/{dzikir-share.ui.tsx,dzikir-share-advanced.ui.tsx,dzikir-share-controls.ui.tsx,dzikir-share.css,dzikir-share.i18n.json}`):** Added `1:1 Persegi` / `1:1 Square` preset pill (`4:5 Feed | 9:16 Story | 1:1 Square` Row 1 + Theme/Latin Row 2 on `375 px` mobile), intrinsic `<img height>` sizing, and `.dzikir-share-stage[data-format='square']`.
- **Static, Unit & Browser Gates:** Added multi-ratio safe-zone and hero scale tests in `dzikir-share-upgrade.test.ts`; passed `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings src/ tests/unit/` (`155` files), `npm run deadcode`, `npm test` (`22` files, `118/118` tests), `npm run build && npm run size`, `npx playwright test tests/e2e/dhikr-sharing.spec.ts` (`9/9`), adversarial verification (`harness-verifier`), and live `vite preview` Chromium inspection (`diffW: 0`, `diffH: 0`, `0 px` overflow across `375x667`/`768x1024`/`1280x800`/OLED, `>= 44 px` controls, `121–211 KB` PNG sizes, `360 px` concise & `540 px` dense JPEG QR round-trips across all 3 aspect ratios, `0` errors).

## [tasbihku-v1.24.3] - 2026-12-05

- **Highlight:** Tighten the Share Dzikir card preview container to its exact `4:5` Feed and `9:16` Story aspect ratio, eliminating unintended side letterboxing.

### Specific UI & Component Changes
- Updated `.dzikir-share-stage` and `.dzikir-share-preview-img` in [src/features/dzikir-custom/dzikir-share.css](src/features/dzikir-custom/dzikir-share.css) to size width via `min(100%, 310px, calc(40dvh * 4 / 5))` (`min(100%, 240px, calc(42dvh * 9 / 16))` for `data-format="story"`) with `aspect-ratio` lock, `var(--shape-corner-sm)` (`8px` default) corner rounding, `box-shadow: 0 0 0 1px var(--md-sys-color-outline-variant), var(--md-sys-elevation-level-2)`, and `object-fit: cover`.

### Test & Verification
- Added preview stage aspect-locked width assertions in [tests/unit/architecture.test.js](tests/unit/architecture.test.js).
- Static, i18n, CSS, type, lint & deadcode gates (`node scripts/check.mjs`, `npm run typecheck`, `npx biome check src/ tests/unit/ --error-on-warnings --reporter=summary` across `154` files, `npm run deadcode`): exit `0`.
- Unit & feature suite (`npx vitest run src/ tests/unit/ --pool=forks --reporter=dot`): `22` test files (`118` tests) passed.
- Headless Chromium live check (`1280x760` Feed/Story/Kertas & `390x680` mobile): `diffW: 0`, `diffH: 0`, exact `0.8` (`4:5`) and `0.5625` (`9:16`) ratios, `0` errors; `npx playwright test tests/e2e/dhikr-sharing.spec.ts` (`9` passed).
- Production build & gzip budgets (`npm run build && npm run size`): exit `0` (`dist/assets/index.js` `11.29 kB` gzip, `dist/assets/index.css` `76.93 kB` gzip, `public/sw.js` synced to `tasbihku-v1.24.3`).

## [tasbihku-v1.24.2] - 2026-12-05

- **Highlight:** Align inner and outer button-group corner radii concentrically with Material Design 3 across Dzikir Receive and Share modals.

### Specific UI & Component Changes
- Updated `.dzikir-recv-tabs` ([src/features/dzikir-custom/dzikir-receive.css](src/features/dzikir-custom/dzikir-receive.css)) and `.dzikir-share-opt-group` / `.dzikir-share-scope` ([src/features/dzikir-custom/dzikir-share.css](src/features/dzikir-custom/dzikir-share.css)) from mismatched `16px` (`--shape-corner-md`) outer corners + `8px` (`--shape-corner-sm`) inner corners to concentric `border-radius: calc(var(--shape-corner-sm) + var(--spacing-xs))` (`12px` at default) with uniform `var(--spacing-xs)` (`4px`) padding and gap around `var(--shape-corner-sm)` (`8px`) inner buttons.

### Test & Verification
- Added concentric button-group regression assertions in [tests/unit/architecture.test.js](tests/unit/architecture.test.js).
- Static, i18n, CSS, type, lint & deadcode gates (`node scripts/check.mjs`, `npm run typecheck`, `npx biome check src/ tests/unit/ --error-on-warnings --reporter=summary` across `154` files, `npm run deadcode`): exit `0`.
- Unit & feature suite (`npx vitest run src/ tests/unit/ --pool=forks --reporter=dot`): `22` test files (`118` tests) passed.
- Playwright E2E sharing suite (`npx playwright test tests/e2e/dhikr-sharing.spec.ts`): `9` tests passed; headless Chromium live modal probe verified `12px` outer / `4px` padding / `8px` inner (`0` errors).
- Production build & gzip budgets (`npm run build && npm run size`): exit `0` (`dist/assets/index.js` `11.29 kB` gzip, `dist/assets/index.css` `76.93 kB` gzip, `public/sw.js` synced to `tasbihku-v1.24.2`).

## [tasbihku-v1.24.1] - 2026-12-05

- **Highlight:** Restore the intentional `❤️` heart emoji in footer copy across Indonesian (`id`) and English (`en`) translations.

### Fixed
- Restored `❤️` in [src/features/settings-shell/settings-shell.i18n.json](src/features/settings-shell/settings-shell.i18n.json) (`"made_with"`: `"Dibuat dengan ❤️ untuk Ummah"` / `"Made with ❤️ for the Ummah"`), preserving localized `{t('made_with')}` rendering in [src/features/settings-shell/settings-menu-footer.ui.tsx](src/features/settings-shell/settings-menu-footer.ui.tsx) and AA contrast.
- Restored `❤️` in [src/features/settings-shell/settings-about.i18n.json](src/features/settings-shell/settings-about.i18n.json) (`"about_footer_info"`: `"Dibuat dengan ❤️ untuk Ummah &bull; Lisensi Open Source (MIT)"` / `"Made with ❤️ for the Ummah &bull; Open Source License (MIT)"`).

### Test & Verification
- Static, i18n, CSS, type, lint & deadcode gates (`node scripts/check.mjs`, `npm run typecheck`, `npx biome check src/ tests/unit/ --error-on-warnings --reporter=summary` across `154` files, `npm run deadcode`): exit `0`.
- Unit & feature test suite (`npx vitest run src/ tests/unit/ --pool=forks --reporter=dot`): `22` test files (`117` tests) passed.
- Production build & gzip budgets (`npm run build && npm run size`): exit `0` (`dist/assets/index.js` `11.29 kB` gzip, `dist/assets/index.css` `76.93 kB` gzip, `public/sw.js` synced to `tasbihku-v1.24.1`).

## [tasbihku-v1.24.0] - 2026-12-05

- **Highlight:** Comprehensive Material Design 3 & Native UI/UX alignment across global tokens/primitives, Tasbih dashboard, Settings & About pages, Guided Player, Custom *Dzikir* Editor/Library/Share modals, and Habits tracker—fixing contrast, tap-target sizing, keyboard focus visibility, and removing AI-slop clutter.

### Design Tokens & Global Primitives (`src/styles/`)
- **Complete MD3 Token & State Layer System (`tokens.css`, `reset.css`, `primitives-controls.css`, `overrides.css`):** Added missing `--md-sys-color-on-tertiary-container` (`#f9dfa5` / `oklch(0.92 0.06 85)`), `--md-sys-motion-easing-standard`, `--md-sys-color-scrim`, subtle tint tokens, and `--badge-*-bg` (`color-mix(in oklab, ...)`). Added `button, input, select, textarea { font-family: inherit; }` to eliminate `Arial` button fallbacks, implemented complete `.btn-filled` (`width: auto` primary), `.btn-block`, `.btn-tonal`, `.btn-outlined`, `.btn-text`, `.btn-danger`, `.btn-tonal-danger`, `.btn-icon--plain`, `.btn-fab-extended`, and `.m3-chip-action` primitives, unified canonical `::before` hover/focus/pressed state layers, replaced `pointer-events: none` on disabled buttons with `opacity: 0.38; cursor: not-allowed`, and extended high-contrast / `forced-colors` rules across all segmented pills and sliders.
- **Typography, Surfaces & Modal Polish (`primitives-core.css`, `primitives-layout.css`, `primitives-overlays.css`):** Consolidated weights to `400`/`500`/`700`, removed decorative display text glow & uppercase `.label-small`/`.m3-toast-action`, stopped view bleed during `.page` transitions with opaque background fill, removed idle lift/scale hover bounce on non-interactive `.card` containers, and standardized `.top-bar .btn-icon` to `44×44px`.

### Feature UI/UX, Accessibility & Visual Refinements (`src/features/`)
- **Tasbih Counter (`src/features/tasbih-counter/`):** Replaced the Apple HIG tab bar in `tasbih-tabs.css` with an M3 Connected Segmented Button (`>= 44px`, `outline-variant` dividers, `secondary-container` active state, arrow-key `tablist` navigation), bumped `#mode-{tasbih,habit}-btn` to `44×44px`, upgraded timer presets & target indicator to `>= 44px` `8dp` `.m3-chip-action` chips, removed infinite `.timer-running` scale pulse and digit neon glow, removed inline FAB/save overrides so `#dashboard-main-btn` and `.btn-filled` modal CTAs use native tokens, added modal focus save/restore + `<label for>` timer labels, and converted `TAP`/`PAUSE`/`START` to natural sentence case (`Tap`, `Jeda`/`Pause`, `Mulai`/`Start`).
- **Settings & About (`src/features/settings-shell/`):** Fixed `.switch` `<input>` `0×0` focus bug (`52×44px` hit box + `3px` pill `:focus-visible` ring on `.slider`) and added thumb focus halo on `.m3-slider`, aligned `.m3-segmented-control` (`ID | EN`) to clean M3 styling, removed cross-feature `#stats-summary`/`.habit-detail-grid` leaks, localized ARIA labels, removed `❤️` footer emoji and low-opacity footer/license text (`>= 4.5:1` AA contrast in Emerald & OLED), added Back navigation and semantic `<h1>`–`<h2>` order on `#page-about`, and replaced radial glow, gradient text, heavy shadows, eyebrow badge, floating pills, and `<44px` license links with grounded MD3 grouped surfaces.
- **Guided Player & Custom Dzikir (`src/features/dzikir-{guided,custom}/`):** Converted `.player-bottom-bar` to an in-flow flex sibling (eliminating bottom reading clipping and redundant `backdrop-filter`), replaced all 16 `!important` overrides on `#player-main-btn` via `.btn-fab-extended`, fixed `#player-reference` contrast (`3.38:1` -> AA compliant), fixed `#icon-27` solid-rectangle fill bug in `#editor-ai-card`, deduplicated empty-state `Buat Baru`/`Terima` CTAs, added visible `<label for>` fields, `44×44px` move/delete controls, and `44px` language `<select>` in `dzikir-editor-card.ui.tsx`, removed raw hex/srgb/rgba overrides, and added focus save/restore across editor/library/AI modals.
- **Habits Tracker (`src/features/habits-ui/`):** Replaced decorative UI emojis (`🔥`, `⚡`, `🎯`, `📿`, `☀️`, `🌙`, `✏️`) with clean SVG icons and plain option text, removed `.habit-card` hover/active bounce, enlarged weekday bubbles, filter chips (`8dp`), preset chips (`8dp`), archived action buttons, and color picker targets (`28px` swatch in `44×44px` hitbox) to `>= 44px`, replaced `display: none` weekday checkboxes with `.sr-only` + keyboard focus ring, fixed skipped-day dashed circle & heatmap legend/stat-card AA contrast, fixed `toast-slide-in/out` canceling transforms, and added `aria-expanded` & modal ARIA/focus restore.

### Test & Verification
- **Static & Unit Gates:** Added MD3 primitive/token/mix/rgba regression checks in `tests/unit/architecture.test.js`; `node scripts/check.mjs`, `npm run typecheck`, `npx biome check src/ tests/unit/ --error-on-warnings` (`154` files), `npm run deadcode`, `npx vitest run src/ tests/unit/ --pool=forks` (`22` files, `117/117` tests), `npm run build`, and `npm run size` (`dist/assets/index.js` `11.29 kB` gz, `dist/assets/index.css` `76.93 kB` gz, largest lazy chunk `habits-ui.feature.js` `18.76 kB` gz) all exited `0`.
- **Browser & E2E Audit:** Live Chromium probe across `15` views (`390×844` Emerald/OLED, modals, Habit Detail calendar, & `1280×800` desktop OLED) recorded `0` WCAG AA contrast failures (`lowContrast=0`), `0` `<44px` tap targets (`smallTargets=0`), `0` horizontal overflows, `0` Arial fallbacks, unclipped `-3px` inset focus on `#tab-counting`, `52×44px` switch hit box + `3px` `:focus-visible` pill ring on `#toggle-oled`, and `1×1px` `.dzikir-sr-only` file input; `npx playwright test` passed `27/29` (`dhikr-sharing.spec.ts` `9/9`, plus the `2` pre-existing untouched `router-nav.ts` `history.back()` race failures documented in `.agents/agent-progress.md`).

## [tasbihku-v1.23.0] - 2026-12-04

- **Highlight:** Upgraded custom *dhikr* Share Studio, card presets, batch QR import, camera reticle scanning, contextual Share/Receive entry points, and security-hardened PWA Web Share Target (`POST /share-target`) while preserving 100% offline-first zero-bloat budgets.

### Share Studio, Card Presets & Carousel (`D1–D4`)
- **Activation-Safe Carousel & LRU Blob Cache (`src/features/dzikir-custom/{dzikir-share-carousel.ts,dzikir-share.logic.ts,dzikir-share.store.ts}`):** Replaced multi-card async wait-before-share with a 2-step **Prepare Cards** (`1–10` cards max) -> synchronous **Send N Cards Now** flow (zero awaits prior to `navigator.share`), added session-scoped full-token memoization and a keyed 10-entry PNG Blob LRU cache cleared on close/item swap, zero-sized offscreen canvases after `toBlob()`, and added page suffixes (`-pN.png`) for multi-page single PNG downloads.
- **Clipboard Image Copy, Card Formats & Controls (`src/features/dzikir-custom/{dzikir-card-presets.ts,dzikir-card-layout.ts,dzikir-share-card.ts,dzikir-card-footer.ts,dzikir-share-actions.ts,dzikir-share.ui.tsx,dzikir-share-controls.ui.tsx,dzikir-share-advanced.ui.tsx}`):** Added direct `ClipboardItem` (`image/png` promise) card copy, `Copy Full Text + Link`, compact 1-row pill controls for `4:5 Feed` (`1080×1350`) vs `9:16 Story` (`1080×1920`), `Emerald` vs WCAG-AA `Parchment` palette, opt-in `Latin` toggle (default OFF), dedicated `.dzikir-share-trunc-note` (`role="status"`), and preserved `sendFullDhikr()` (`{ title, url }`) parity.

### Batch QR Receive, Camera Reticle & Entry Points (`D5–D8`)
- **Multi-Image Batch QR & Compact Page Ordering (`src/features/dzikir-custom/{dzikir-receive-batch.ts,dzikir-share-compact.ts,dzikir-qr-scanner.ts,dzikir-receive.logic.ts}`):** Added backwards-compatible optional 3rd compact tuple `pageNumber` (`1..50`) alongside natural filename & picker ordering, capped raster-only batch imports at 20 files / 15 MB per file (`image/svg+xml` blocked), grouped cards by normalized *dhikr* name, deduplicated via `pageSignature`, guarded scan cancellation via monotonic `receiveScanSeq`, and zeroed temporary crop canvases.
- **Resilient Camera & Contextual Entry Points (`src/features/dzikir-custom/{dzikir-qr-camera.ts,dzikir-receive-camera.ui.tsx,dzikir-receive.ui.tsx,dzikir-receive-preview.ui.tsx,dzikir-list.ui.tsx,dzikir-receive.css,dzikir-receive.i18n.json}`, `src/features/dzikir-guided/{dzikir-guided.ui.tsx,dzikir-guided.i18n.json,dzikir-player.css}`):** Alternated full-frame + 60% center-reticle (`960 px`) camera scanning, triggered haptic tick (`vibrate(40)`) strictly after payload validation, kept the camera active with a 2s-debounced polite live pill on invalid QRs, preserved `#receive-preview-name` text `<div>` with collapsed rename toggle and sticky `.dzikir-recv-actions`, added modal focus capture/restore, added an empty-list Receive CTA, and exposed a custom-only 1-tap Share button in the *dhikr* player.
- **Security-Hardened PWA `share_target` (`public/{manifest.json,sw.js}`, `src/features/settings-shell/backup-routing.ts`, `src/features/dzikir-custom/{dzikir-share-target.ts,dzikir-custom.contract.ts,dzikir-custom.feature.ts}`):** Configured `POST /share-target` (`multipart/form-data`, `image/*`) in the SW with same-origin + `navigate` checks, pre-write inbox clear, 20-file / 15 MB / 50 MB / 5-minute TTL guards, `GET`-only runtime caching, `303 /#share-target=1` redirect, and immediate cache deletion upon Receive handoff.

### Verification
- **Static & Unit Gates:** `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings src/` (`150` files), `npm run deadcode`, `npm test` (`22` files, `116/116` tests passing including `dzikir-share-upgrade.test.ts` and `dzikir-receive-batch.test.ts`), `npm run build`, and `npm run size` (`dist/assets/index.js` `11.29 kB` gz, `dist/assets/index.css` `76.67 kB` gz, largest lazy chunk `18.46 kB` gz) all exited `0`.
- **Browser & E2E:** `npx playwright test tests/e2e/dhikr-sharing.spec.ts` passed `9/9` Chromium tests; live `vite preview` Chromium probe verified empty-list Receive CTA, custom vs. guided Player Share visibility, `1080×1350` Emerald (`119,289 B`) & `1080×1920` Story Parchment (`375,443 B`) PNGs with Latin & truncation notice, 2-step carousel share (`2` files), `0 px` horizontal overflow across `375×667` / `375×812` / `768×1024` / `1280×800` + OLED, `>= 44 px` touch targets, out-of-order batch QR ordering, SW `POST /share-target` `303` redirect + immediate cache cleanup, and `0` console/page/request errors.

## [tasbihku-v1.22.1] - 2026-12-04

- **Highlight:** Added sequential **Append Pages** import in Receive Preview so single-page or partial QR cards can be merged cleanly onto any existing custom *dhikr* sequence with automatic exact-duplicate page filtering.

### Receive Sequence Append & Deduplication
- **Merge & Deduplication Engine (`src/features/dzikir-custom/{dzikir-receive-merge.ts,dzikir-custom.store.ts,dzikir-receive.logic.ts}`):** Extracted `findDuplicateCustomDzikir`, `pageSignature`, `computeAppendPlan`, and `mergePagesIntoTarget`. Automatically skips incoming pages whose normalized `(arabic, latin, translation, reference, target)` signature matches an existing page in the target sequence while preserving repeated Arabic verses with distinct Latin or target counts, assigns strictly monotonic collision-free page IDs, and enforces the 50-page sharing ceiling (`MAX_CUSTOM_PAGES = 50`).
- **Extracted Preview UI & Sequence Picker (`src/features/dzikir-custom/{dzikir-receive-preview.ui.tsx,dzikir-receive.ui.tsx,dzikir-share.css,dzikir-share.i18n.json}`):** Added a target custom-sequence `<select>` picker (`appendTargetId`, auto-selected when a name or Arabic match exists), live add/skip/limit status feedback, and an **Append (+N)** action alongside **Replace Existing** and **Save as New** (`>= 44 px` touch targets across `375 px` phones).

### Verification
- **Static & Unit Gates:** `npm run check`, `npm run typecheck`, `npx biome check --error-on-warnings src/` (`142` files), `npm run deadcode`, `npm test` (`20` files, `109/109` passing including `dzikir-receive-append.test.ts`), `npm run build`, and `npm run size` (`index.js` `11.28 kB` gz, `index.css` `76.67 kB` gz, largest lazy chunk `18.46 kB` gz) all exited `0`.
- **Browser & E2E:** `npx playwright test tests/e2e/dhikr-sharing.spec.ts` passed all `9/9` Chromium tests; live `vite preview` Chromium sequential append check confirmed Card 1 -> Save + Card 2 -> Append (+1) builds a 2-page sequence preserving the item ID, re-scanning Card 2 skips the duplicate and disables Append, `0 px` horizontal overflow at `375x812`, `>= 44 px` controls, and `0` console/page errors.

## [tasbihku-v1.22.0] - 2026-12-04

- **Highlight:** Elevated the 4:5 Deep Emerald *dhikr* share card to match TasbihKu's *dhikr* player typography and colors while reducing PNG file size by ~6x (~193 KB), streamlined the Share Studio controls, and upgraded QR screenshot decoding, camera ergonomics, and duplicate import handling.

### Visual & Share Card Studio (`Pass 1`)
- **Enhanced Deep Emerald Manuscript Card (`src/features/dzikir-custom/{dzikir-card-layout.ts,dzikir-share-card.ts,dzikir-card-footer.ts}`):** Replaced full-canvas gradient shading with flat layered Emerald surfaces (`#0e1b15` ground, `#12211a` recessed panel, `#0c1812` footer band) to cut exported PNG size down to ~193 KB while preserving crisp edges across chat compression; added double hairline framing, geometric corner ornaments, gold diamond dividers, a rounded Warm Ivory (`#f4efe2`) QR plate, and balanced orphan-free line wrapping (`wrapBalancedLines`). Matched the app's *dhikr* player styles (`Amiri Quran` 400 in Warm Gold `#dcc48c` for Arabic, `italic 500` Muted Sage `#c5cfc8` for translation, quiet `500` Sage `#9ca8a1` for *dalil*; strictly zero Latin).
- **Card-First Share Studio & Controls (`src/features/dzikir-custom/{dzikir-share-compact.ts,dzikir-custom.store.ts,dzikir-share-actions.ts,dzikir-share.logic.ts,dzikir-share.ui.tsx,dzikir-share-controls.ui.tsx}`):** Streamlined the modal header to a single compact line so the 4:5 card leads immediately on mobile; added an explicit **All Pages / This Page Only** QR scope toggle whenever a multi-page set fits full QR capacity (`<= 560` chars), added **Copy Caption** (formatted social text omitting Latin), added multi-card **Share All** carousel support (up to 10 PNGs via Web Share Level 2), and populated the full transfer URL before Canvas PNG generation so link sharing stays resilient on PNG failure.

### QR Scanner & Receive Ergonomics (`Pass 2`)
- **Multi-Pass Screenshot Decoding & Camera Torch (`src/features/dzikir-custom/{dzikir-qr-scanner.ts,dzikir-qr-camera.ts,dzikir-receive-camera.ui.tsx,dzikir-receive-scanner.ui.tsx}`):** Added centered-square and tall-portrait crops plus high-contrast luminance normalization in `decodeQrFromImageFile`, uploaded image thumbnail previews in the Image tab, a compact camera idle/error status card replacing the empty black 4:3 frame, four-corner Emerald alignment brackets with a live scanning status pill, hardware-gated Torch/Flashlight toggle, and haptic tick feedback (`ports.media.vibrate(40)`) on scan detection.
- **Duplicate-Aware Import (`src/features/dzikir-custom/{dzikir-receive.logic.ts,dzikir-receive.ui.tsx,dzikir-share.css,dzikir-share.i18n.json}`):** Detects incoming *dhikr* matching an existing custom entry by normalized title or Arabic sequence and offers **Replace Existing** (preserving item ID) alongside **Save as New**.

### Verification
- **Static & Unit Gates:** `npm run check`, `npm run typecheck`, `npm run deadcode`, `npm test` (`19` files, `105` tests passing), `npm run build`, and `npm run size` (`index.js` `11.28 kB` gz, `index.css` `76.67 kB` gz, largest lazy chunk `18.46 kB` gz) all exited `0`.
- **Feature Lint & Playwright E2E:** `npx biome check --error-on-warnings src/features/dzikir-custom/` passed cleanly; `npx playwright test tests/e2e/dhikr-sharing.spec.ts` passed all `9/9` Chromium tests (`1080/720/540/360 px` JPEG QR round-trips, dense page-3 QR import, Send full dhikr, no-QR link fallback, cancel share sheet, and PNG failure recovery); live `vite preview` audit confirmed `1080x1350` Emerald manuscript PNG export (`192,834 B`), `0 px` horizontal overflow across `375x812`/`768x1024`/`1280x800` + OLED mode, `>= 44 px` touch targets, duplicate `Replace Existing` flow, and `0` console/page errors.

## [tasbihku-v1.21.1] - 2026-12-03

### Added

- **Send full dhikr** shares a link to every page from the card preview. Browsers without native link sharing offer a clipboard or manual-copy fallback. The link is available as soon as it is encoded, including when PNG export fails.

### Changed

- The 4:5 export reserves space for an integer-scaled QR with a four-module white margin. The footer and its Indonesian and English labels adapt to the code’s size.
- Cards identify whether scanning imports a single dhikr, the whole sequence, or the selected page. A card without a QR tells the recipient how to request the link.

### Verification

- `npm.cmd run test:e2e -- dhikr-sharing.spec.ts` passed all 9 Chromium tests. The short card imported from its original PNG and 720, 540, and 360 px JPEGs at 80% quality. A dense 720 px JPEG imported only the selected page. Browser tests also exercised full-link preview, native sharing and cancellation with test doubles, clipboard fallback, and PNG export failure.
- `npm.cmd run test:e2e -- dhikr-sharing.spec.ts --grep QR` passed all 6 matching tests.
- In an isolated LF copy of the Windows worktree, `npm run check`, `npm run typecheck`, `npm run lint`, `npm run deadcode`, `npm test` (101 tests), `npm run build`, `npm run size`, and `npm run test:e2e -- dhikr-sharing.spec.ts` (9 tests) exited 0.

## [tasbihku-v1.21.0] - 2026-12-03

- **Highlight:** Replaced raw long custom-dhikr share links with an offline-first **4:5 Share Card Studio** (`1080x1350` PNG featuring Arabic script, translation, dalil citation, the TasbihKu tasbih mark, and an on-the-fly QR code) paired with a compact `deflate-raw` v2 share codec (`#d=z.<token>`) and a 3-mode **Receive** modal supporting **QR Image Upload/Paste**, **Live Camera QR Scan**, and **Link/Code Paste**.

### Specific UI & Component Changes
- **4:5 Portrait Share Card Studio (`src/features/dzikir-custom/{dzikir-card-layout.ts,dzikir-share-card.ts,dzikir-share.ui.tsx,dzikir-share.css}`):** Added a lazy-loaded Canvas 2D card renderer (`1080x1350`, Deep Emerald & Warm Gold palette verified >= 9.8:1 WCAG AA) displaying strictly Arabic (`Amiri` / `Amiri Quran` RTL), translation, dalil citation (`reference`), repetition/page badge, official 18-bead tasbih mark, and a crisp integer-scaled QR code (`qr`). Includes live 4:5 preview, multi-page navigator, QR density scope banner, Web Share API file sharing (`Share Image`), `Download PNG`, and collapsible compact Link & Code drawer.
- **3-Tab Receive & QR Scanner (`src/features/dzikir-custom/{dzikir-qr-scanner.ts,dzikir-receive-scanner.ui.tsx,dzikir-receive.ui.tsx,dzikir-receive.logic.ts,dzikir-share.i18n.json}`):** Built accessible ARIA tabs (`From Image` file picker, drag-drop, and clipboard paste; `Scan Camera` via `getUserMedia` with automatic track cleanup on decode, tab switch, modal close, unmount, or visibility hidden; `Link / Code` fallback) powered by native `BarcodeDetector` with lazy `qr/decode.js` fallback, and added dalil display to the Receive Preview cards.

### Core Logic & Codec Upgrades
- **Compact v2 Codec & Short Deep-Link Routing (`src/features/dzikir-custom/{dzikir-share-compact.ts,dzikir-share-codec.ts}`, `src/features/settings-shell/backup-routing.ts`):** Introduced compact positional tuple serialization + native `CompressionStream('deflate-raw')` (`z.` prefix with `c.` fallback and `262,144 B` decompression bomb limit), short `#d=` and `?d=` routing aliases while maintaining full backward compatibility with v1 `#dzikir=`/`?dzikir=` links, and adaptive QR density selection (`full` collection -> featured `page` -> `none` with Copy Link fallback).

### Test & Verification
- **Static, Unit & Bundle Gates:** `npm run check` (`exit 0`), `npm run typecheck` (`exit 0`), `npm run lint` (`138` files, `exit 0`), `npm run deadcode` (`exit 0`), `npm test` (`18/18` files, `99/99` tests passing including compact v2 compression/bomb-cap, synthetic pixel QR encode-decode round-trip, QR capacity tiering, adaptive typography, and 3-tab Receive UI coverage), `npm run build`, and `npm run size` (`index.js` `11.28 kB` gz <= `15 KB`, `index.css` `76.67 kB` gz <= `78 KB`, `dzikir-share-card.js` `2.83 kB` gz, QR encoder chunk `6.77 kB` gz, QR decoder chunk `16.41 kB` gz).
- **Live Browser Verification (Playwright Chromium `375x812`, `768x1024`, `1280x800`, OLED mode):** Verified 1080x1350 PNG card generation & visual layout, multi-page switcher, downloaded PNG re-import via `#receive-qr-file` QR decoding back into custom collection with dalil, keyboard tab navigation, camera error fallback UI, `#d=` deep-link preview, `0px` horizontal overflow, `>= 44px` tap targets, and `0` console/page errors.

## [tasbihku-v1.20.1] - 2026-12-03

- **Highlight:** Replaced the opaque box notification icon/badge with a unified, backgroundless SVG tasbih silhouette (`public/icon.svg`, `public/icon-badge.svg`) and raster fallbacks (`public/notification-badge.png`, `public/notification-icon.png`), and regenerated all PWA/browser application icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon.ico`) in visual harmony.

### PWA Icons, Notifications & Manifest Changes
- **Backgroundless SVG Logo & Monochrome Badge (`public/icon.svg`, `public/icon-badge.svg`, `public/notification-badge.png`, `public/notification-icon.png`):** Crafted a clean 18-division geometric tasbih mark without any background box (with `@media (prefers-color-scheme: light)` adaptive contrast in `icon.svg`), plus a `96x96` monochrome white transparent PNG (`notification-badge.png`, `1,554 B`) and `192x192` transparent color PNG (`notification-icon.png`, `9,501 B`) so Android and desktop PWA notifications display the crisp tasbih silhouette rather than a solid square box.
- **Harmonious Application Icons & Fallbacks (`public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `public/apple-touch-icon.png`, `public/favicon.ico`):** Regenerated all raster app icons from the exact same vector mark on TasbihKu's `#0e1b15` emerald surface (including a full-bleed `512x512` `maskable` icon verified inside the 80% safe zone, `180x180` opaque `apple-touch-icon.png`, and `16/32/48` transparent `favicon.ico` reduced `109,586 B` -> `3,967 B`).
- **Notification & PWA Shell Wiring (`src/features/habits-ui/habits-reminders.ts`, `index.html`, `public/manifest.json`, `public/sw.js`, `vite.config.js`):** Updated all reminder/dzikir/timer notifications to pass `icon: './notification-icon.png'` and `badge: './notification-badge.png'`, added SVG/icon links in `index.html`, added `id`, `maskable`, and `monochrome` entries to `manifest.json`, and updated SW/Vite precache lists.

### Test & Verification
- **Static, Unit & Dead-Code Gates:** `npm run check` (`exit 0`), `npm run typecheck` (`exit 0`), `npm run lint` (`131` files, `exit 0`), `npm run deadcode` (`exit 0`), and `npm test` (`17/17` files, `94/94` tests passing including new notification icon/badge regression coverage in `src/features/habits-ui/habits-ui.test.ts`).
- **Build, Budget & Live Preview:** `npm run build` (`757ms`, `dist/assets/index.js` `11.28 kB` gz, `dist/assets/index.css` `76.67 kB` gz) and `npm run size` (`CHECK PASS scope=--size exit=0`); verified all 13 public/manifest/icon routes return HTTP `200` with `0` console/page errors on `vite preview` in headless Chromium.

## [tasbihku-v1.20.0] - 2026-12-03

- **Highlight:** Completed the **Theme Customizer & Presets** feature end-to-end: wired dynamic OKLCH seed tokens across accents and non-OLED surfaces while preserving neutral Apple dark gray OLED surfaces, resolved the `fontScale` / `arabicFontSize` clobbering bug, upgraded `<SchemaForm />` with bilingual `id`/`en` localization and M3 sliders, added live palette swatches and CSS `@import`/size validation, and synced cross-tab `themeProfile` state.

### Specific UI & Component Changes
- **Dynamic OKLCH Theme System (`src/styles/tokens.css`, `src/styles/primitives-*.css`, `src/features/settings-shell/settings-about.css`, `src/features/tasbih-counter/tasbih-timers.css`, `src/features/habits-ui/habits-charts.css`):** Bound `--md-sys-color-primary*`, `--md-sys-color-secondary-container*`, `--color-toast-success-*`, and subtle non-OLED surfaces inside `@supports (color: oklch(0.5 0.1 158))` to `--seed-hue` and `--seed-chroma`, switched `color-mix` interpolation to `in oklab`, preserved `body.oled-mode` neutral Apple dark gray surfaces (`#000000`, `#161817`..`#3a3a3c`), and replaced all 10 hardcoded `rgba(140, 214, 181, ...)` / `rgba(220, 196, 140, ...)` rules with `color-mix(in oklab, ...)`.
- **Customizer Panel & Bilingual `<SchemaForm />` (`src/shared/schema-form.tsx`, `src/features/settings-shell/settings-customizer.{ui.tsx,css,i18n.json}`):** Added `labelKey`, `groupKey`, and `unit` support to `<SchemaForm />` with `.m3-slider` fill progress (`--slider-pct`), added preset color swatch dots (`Emerald`, `Gold`, `Ocean`, `Compact`), `Custom` divergence badge, 4-tile live palette preview strip, URL/Safe-Mode override notices, inline `@import` / `16 KB` CSS error feedback, `<input type="file">` reset on re-import, complete preset JSON export, and lazy `settings-customizer.{css,i18n.json}` (`0B` shell overhead).
- **Shape, Typography & Motion Token Alignment (`src/styles/tokens.css`, `src/main.ts`, `src/features/settings-shell/{theme-settings.ts,settings-menu.css}`, `src/features/tasbih-counter/*.css`, `src/features/dzikir-custom/*.css`):** Decoupled `--arabic-font-base` so `arabicFontSize * fontScale` composes cleanly, replaced hardcoded pixel radii (`20px`/`16px`/`12px`/`8px`) on cards/rows/modals with `--shape-corner-*` / `--radius-base` tokens, and fixed `--md-sys-motion-duration-short4` in `tasbih-counter.css`.

### Core Logic & Persistence Workflows
- **CSS Safety, Preset Matching & Live Sync (`src/shared/customizer.ts`, `src/features/settings-shell/{theme-settings.ts,settings-shell.feature.ts}`):** Added `validateCustomCss` (`@import` block and `16 KB` cap in both editor apply and JSON import), `findMatchingPreset`, `hasUrlTokenOverrides`, `syncThemeMetaColor()` for dynamic `<meta name="theme-color">`, and reactive `themeProfile` subscription in `settings-shell.feature.ts` for cross-tab and restore updates.

### Test & Verification
- **Static & Dead-Code Gates:** `npm run check` (`exit 0`, incl. `--size`), `npx --no-install tsc --noEmit --pretty false` (`0` errors), `npx --no-install biome check --error-on-warnings` (`131` files, `0` errors), `npm run deadcode` (`exit 0`).
- **Unit & Architecture Suites (`npm test`):** `17/17` files, `93/93` tests passing (expanded `tests/unit/schema-form.test.ts`, `tests/unit/architecture.test.js`, and `src/features/settings-shell/settings-smoke.test.ts`).
- **Bundle & Live Chromium Verification (`npm run build && npm run size` + Playwright `390x844` & `800x800`):** `dist/assets/index.js` `11.28 kB` gz (`<= 15 KB`), `dist/assets/index.css` `76.67 kB` gz (`<= 78 KB`), `settings-customizer.css` `0.83 kB` gz, `settings-customizer.ui.js` `3.26 kB` gz; verified `Emerald`/`Gold`/`Ocean`/`Compact` presets, extreme hues `0°/60°/180°/270°` (`5.86:1`–`10.21:1` WCAG AA contrast), OLED mode (`rgb(0, 0, 0)` + dynamic primary `9.38:1`), `fontScale` composition (`34.56px`), `@import` rejection, `?safe=1`, `0px` horizontal overflow, `>= 44px` tap targets, and `0` console/page errors.

## [tasbihku-v1.19.1] - 2026-12-03

- **Highlight:** Fixed all post-refactor Preact UI, CSS cascade, and i18n regressions compared against `v1.17.1` (`#page-menu` raw translation keys and unstyled header/empty-state buttons, Habit Detail modal desktop 2-column centered layout, Dzikir Editor AI card and restore-button centering, duplicate `+` in `+ Tambah Kebiasaan`, and missing/hardcoded habit & chart strings).

### Specific UI & Component Changes
- **Menu & Shared Action Primitives (`src/styles/primitives-controls.css`, `src/styles/primitives-containers.css`, `src/features/settings-shell/settings-menu.css`):** Promoted `.m3-chip-action` (including `.active` state) and `.m3-btn-action` to `src/styles/primitives-controls.css` and `@container modal-viewport` rules to `src/styles/primitives-containers.css` (imported in `style.css` before `overrides.css`) so `#page-menu` action pills, Customizer chips, and modal sizing render identically in all feature modes; widened `.menu-time-input` (`min-width: 118px; width: auto`) to prevent 12-hour `AM/PM` clipping.
- **Habit Detail Modal Cascade & Habit UI Fixes (`src/features/habits-ui/`):** Extracted `.heatmap-*`, `.habit-chart-*`, and `.chart-*` styles into `habits-charts.css` (imported by `habits-detail.ui.tsx` and `habits-progress.ui.tsx`), placed `@media (min-width: 600px)`, `@container habit-detail`, and `@supports` fallback rules after base `.habit-detail-*` rules in `habits-detail.css` (adding `min-width: 0` on `.habit-detail-grid > *`) so desktop detail modals center as 2-column rounded sheets with compact calendar cells; removed duplicate `<span>+</span>` before `t('habit_add_btn')` in `habits-list.ui.tsx`.
- **Dzikir Editor & Custom List Cards (`src/features/dzikir-custom/`):** Moved `.editor-ai-card*` styles from `dzikir-ai.css` to `dzikir-editor.css`, moved `.custom-dzikir-empty-card` from `dzikir-editor.css` to `dzikir-custom.css`, set `#editor-btn-restore` to `inline-flex` and hid `#editor-spacer` when restore is shown in `dzikir-editor.ui.tsx` to center the page title.

### Core Logic & i18n Reactivity
- **Reactive `t()` Signal & Bundle Placement (`src/shared/i18n.ts`, `src/shared/i18n-core.json`, `src/features/settings-shell/settings-menu.i18n.json`):** Added an `@preact/signals-core` `i18nVersion` signal read by `t()` and bumped on `registerTranslations()` and `setLanguage()` so lazy feature bundles trigger Preact re-renders; homed menu-shell keys in `settings-menu.i18n.json` (`settings-shell.feature.ts`), shared cross-feature keys in `i18n-core.json`, and missing/hardcoded keys (`days`, `btn_undo`, `modal_habit_deleted`, `modal_azkar_deleted`, `habit_edit_kebiasaan`, `habit_library_group`, `custom_azkar_group`, `habit_chart_not_enough_data`, chart weekday labels, and `settings-customizer-entry.ui.tsx`) across their owning `.i18n.json` files.

### Test & Verification
- **Regression Suites & Full Gates:** Added reactive `registerTranslations`, menu/core key coverage, habit add/edit/streak label checks, and CSS cascade/placement guards in `tests/unit/i18n.test.js`, `tests/unit/architecture.test.js`, and `src/features/habits-ui/habits-ui.test.ts`; verified `npm run check`, `npm run typecheck`, `npm run lint` (`131` files), `npm run deadcode`, `npm test` (`17/17`, `90/90`), `npm run build`, `npm run size`, and headless Chromium Playwright checks (`800x800` & `390x844`, `0` raw keys, `0` console/page errors, `0px` horizontal overflow).

## [tasbihku-v1.19.0] - 2026-12-03

- **Highlight:** Aligned TasbihKu with all `architecture-discipline.md` guidelines: strict capability ports across features, declarative `<Slot />` shell with `<FeatureErrorBoundary>` isolation and manifest-driven boot, `<SchemaForm />` Theme Customizer cascade with `adoptedStyleSheets`, tokenized feature CSS, hardened signal/listener lifecycle, and expanded structural CI gates (`index.js` `11.11 kB` gz <= `15 KB`, `index.css` `76.21 kB` gz <= `78 KB`).

### Specific UI & Component Changes
- **Declarative `<Slot />` & `<FeatureErrorBoundary>` Shell:** Replaced 6 hardcoded feature modal root divs in `index.html` with `<div id="app-modals-root"></div>` mounted lazily via `mountShellSlots()` (`src/app/slots.tsx`), wrapped rendered slots in `<FeatureErrorBoundary>` with Reset retry (`src/app/error-boundary.tsx`), and migrated all UI mounts across `settings-shell`, `tasbih-counter`, `habits-ui`, `dzikir-guided`, and `dzikir-custom` to ordered `registerSlot(...)` contributions.
- **Lazy `<SchemaForm />` Theme Customizer & Cascade:** Added `SettingsCustomizerBody` (`src/features/settings-shell/settings-customizer.ui.tsx`) launched on demand from `settings-panel` (`settings-customizer-entry.ui.tsx`), backed by `CustomizerTokensSchema`, presets (`emerald`, `gold`, `ocean`, `compact`), `resolveEffectiveTokens` cascade (`default < preset < user < URL`), `adoptedStyleSheets` `@layer overrides` injection (`src/shared/customizer.ts`), and JSON preset export/import with `?safe=1` safe-mode bypass.
- **Zero-Hex & Tokenized Feature CSS:** Added semantic elevation (`--z-base` through `--z-toast`) and semantic color tokens in `src/styles/tokens.css`, removed 35 raw hex literals and raw `z-index` numbers across 13 feature CSS files (`@layer features`), adopted logical CSS properties and `data-feature`/`data-part` hooks, and adjusted `--color-toast-success-badge` to `#247347` for WCAG AA badge contrast (`5.80:1`).

### Core Logic & Audio/Haptic Workflows
- **Capability Port Boundary:** Extended `MediaPort` and `SystemPort` in `src/app/ports.ts` (keeping `media` lazy-loaded and toast notifications single-arg mock compatible) and routed all 25 direct feature imports of `shared/{storage,media,system,toast}` across 18 feature files through `ports.{storage,media,system,notify}`.
- **Manifest Boot, Intent Preload & Bus Middleware:** Extended `FeatureManifest` (`boot`, `order`, `contributions`, `keys`, `preload`, `settings`) in `src/app/define-feature.ts`, replaced hardcoded boot imports in `src/main.ts` with `loadBootFeatures()` + `scheduleIdlePreloads()` + `app:booted` hooks, wired menu hover/focus preloading in `settings-shell`, and added `intercept`, `registerCommandAlias()`, `undo` / `undoLastCommand()` (20-entry stack), and `getRegisteredCommands()` in `src/app/command-bus.ts`.
- **Store Signal & Listener Hygiene:** Exposed `stateSignals.themeProfile` + `PersistedStateSchema` validation (`src/shared/state-defaults.ts`, `src/shared/state.schema.ts`), split >150L shared modules (`storage-sync.ts`, `store-persistence.ts`, `media-tones.ts`), relocated `confetti.ts` into `src/features/habits-ui/habits-confetti.ts` with `AbortController` + `prefers-reduced-motion` guards, replaced deep JSON clone calls with `structuredClone`, added `AbortController` listener cleanup (`keyboard-shortcuts.ts`, `settings-shell.feature.ts`), and used `.peek()` in hotkey/AI/stopwatch paths.

### Architecture & Tooling
- **Expanded Static Gates & Feature Scaffolding:** Added `scripts/check-graph.mjs` (DAG cycle check, `@feature` header-vs-manifest parity, direct shared-port enforcement), `scripts/new-feature.mjs` (`npm run new:feature`), junction-safe `scripts/run-knip.mjs`, raw hex / raw `z-index` feature CSS checks + `src/shared/ <= 150L` limit in `scripts/check.mjs`, Biome `noRestrictedImports` rule on `src/features/**`, and refreshed `CODEMAP.md`, `PLATFORM.md`, `docs/ARCHITECTURE.md`, and `.agents/PROJECT_MAP.md`.

### Test & Verification
- Static & dead-code gates: `npm run check` (`exit 0`, incl. `--feature`, `--size`, and `check-graph.mjs`), `npm run typecheck` (`tsc --noEmit --pretty false`, `0` errors), `npm run lint` (`biome check --error-on-warnings`, `131` files, `0` errors), `npm run deadcode` (`knip` via realpath, `0` unused files/exports/types, `exit 0`).
- Unit & feature suites (`npm test`): `17/17` files, `87/87` tests passing (expanded `architecture.test.js`, `store-schema.test.ts`, and `schema-form.test.ts`).
- Production bundle & size (`npm run build && npm run size`): `164` modules, `dist/index.html` `8.03 kB` (`2.96 kB` gz), `dist/assets/index.js` `32.38 kB` (`11.11 kB` gz <= `15 KB`), `dist/assets/index.css` `145.06 kB` (`76.21 kB` gz <= `78 KB`), largest lazy chunk `habits-ui.feature.js` `18.25 kB` gz (<= `40 KB`), `CHECK PASS scope=--size exit=0`.
- Live headless Chromium & WCAG contrast audit: Verified `390x844` and `900x800` (`overflow=0px`, tap + modal reset, OLED `rgb(0, 0, 0)` + `.menu-row` `rgb(44, 44, 46)`, lazy Customizer Gold `hue=78` + `adoptedStyleSheets=1`, ID/EN switching & `#page-menu` `Enter` activation, `?safe=1` recovery, `0` console/page errors) and `contrast-check.py` (`4.67:1`–`13.70:1`, `#247347` toast badge `5.80:1 PASS`).

## [tasbihku-v1.18.0] - 2026-12-03

- **Highlight:** Completed the 4-phase, 10-step Tier-1 Strangler Fig refactor migrating TasbihKu from Vanilla JS + monolithic `index.html` (`1,314L`) to Strict TypeScript (`allowJs: false`, `0` `.js` under `src/`), Preact, `@preact/signals` / `@preact/signals-core`, and lazy Valibot validation, while shrinking the eager shell bundle by >50% (`20.6 KB` -> `10.03 KB` gz) and `index.html` by >93% (`1,314L` -> `88L`).

### Specific UI & Component Changes
- **Declarative Preact UI Across All 5 UI Features:** Migrated `dzikir-guided`, `tasbih-counter`, `settings-shell`, `dzikir-custom`, and `habits-ui` to declarative `.ui.tsx` components (`0` `innerHTML` string builders), preserving all DOM IDs, M3 Expressive stroke-free tonal surfaces, neutral Apple dark gray OLED ramp (`#161817`..`#3a3a3c`), and `>=44px` tap targets.
- **Minimal Shell HTML & Lazy Feature CSS:** Reduced `index.html` from `1,314L` to `88L` (`dist/index.html` `8.25 kB` / `3.00 kB` gz) and cleaned `style.css` to `@layer` + `src/styles/*` only (`dist/assets/index.css` `75.96 kB` gz), moving all feature stylesheets into lazy chunks (`0.59–3.68 kB` gz) and adding `content-visibility: auto` on `.habit-card`.
- **OKLCH Seed Tokens & `<SchemaForm>`:** Wired `--seed-hue`, `--seed-chroma`, `--radius-base`, `--density`, `--font-scale`, `--motion-scale`, and `@supports (color: oklch(...))` derived tokens in `src/styles/tokens.css`, safe-mode/reduced-motion rules in `src/styles/overrides.css`, per-feature Valibot `uiMeta` schemas (`settings-shell.schema.ts`, `tasbih-counter.schema.ts`, `habits-ui.schema.ts`), and `src/shared/schema-form.tsx`.
- **Resolved Global `#page-menu` Keyboard Hijack:** Retired `src/app/dom-bridge.js` in favor of lazy, page-scoped `src/app/keyboard-shortcuts.ts`, restoring native `Enter`/`Space` `<button>`/`<a>` activation on `#page-menu`, `#page-about`, `#page-stats`, and `#page-editor`.

### Core Logic & Audio/Haptic Workflows
- **Signal-Backed Store & Safe-Mode Recovery:** Replaced the transitional Proxy in `src/shared/store.ts` with `@preact/signals-core` leaf signals + `Object.defineProperty` accessors and `flushTouchedCollections()` on `saveState()`. Added Valibot `PersistedStateSchema` hydration with IndexedDB quarantine (`tasbihKuCorruptBackup`) and `?safe=1` safe-mode boot recovery (`src/main.ts`).
- **Capability Ports & Auto-Discovery:** Introduced `src/app/ports.ts` (with lazy `media` and `toast` ports), `src/app/define-feature.ts`, `import.meta.glob` feature auto-discovery in `src/app/feature-registry.ts`, declarative `<Slot />` in `src/app/slots.tsx`, and user-activation gating on `navigator.vibrate()` in `src/shared/media.ts`.

### Dzikir & Habits Engine / Tooling
- **Valibot Validation & Lazy Charts:** Converted `habits-core` (`7/7`) and `habits-ui` (`0` `.js`) to strict TS, kept `habits-charts-heatmap.tsx` (`1.32 kB` gz) and `habits-charts-trends.tsx` (`2.06 kB` gz) dynamically imported, and wired Valibot `safeParse` into `backup-routing.ts`, `dzikir-share-codec.ts`, and `dzikir-ai-prompt.ts` (shared lazy Valibot chunk `2.06 kB` gz).
- **Strict Tooling & Tightened Budgets:** Added `tsconfig.json` (`allowJs: false`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`), `biome.json`, `knip.json`, `PLATFORM.md`, updated `scripts/{check,codemap}.mjs` and `scripts/bump-version.js` (`src/app/version.ts`), updated `docs/ARCHITECTURE.md` and `AGENTS.md`, and tightened `size.config.json` (`shellJsMaxGzBytes: 15360`, `shellCssMaxGzBytes: 79872`).

### Test & Verification
- Structural & static gates: `npm run check` (`exit 0`), `tsc --noEmit --pretty false` (`0` errors), `biome check --error-on-warnings` (`124` files, `0` errors), `knip` (`0` unused files/exports/types, `exit 0`).
- Unit & feature tests (`npm test`): `17/17` files, `85/85` tests passing (including `store-schema.test.ts`, `keyboard-shortcuts.test.ts`, `schema-form.test.ts`, and live Preact renders for all 5 UI features).
- Production bundle & size (`npm run build && npm run size`): `153` modules, `dist/index.html` `8.25 kB` (`3.00 kB` gz), `dist/assets/index.js` `29.12 kB` (`10.03 kB` gz `<= 15 KB`), `dist/assets/index.css` `144.36 kB` (`75.96 kB` gz `<= 78 KB`), `CHECK PASS scope=--size exit=0`.
- Live Chromium & contrast audit: Verified `390x844` and `900x800` in Emerald & OLED (`#1c1c1e`, `#2c2c2e`, `#3a3a3c`), ID & EN switching, `#page-menu` `Enter` button navigation, `?safe=1` safe mode, `0` console/page errors, `0px` horizontal overflow, and WCAG AA contrast (`contrast-check.py`: `4.61:1`–`13.70:1`).

## [tasbihku-v1.17.1] - 2026-11-30

- **Highlight:** Switch OLED surfaces to neutral Apple-style dark gray

### Specific UI & Component Changes
- Added/updated UI elements, responsive container queries, or M3 components.

### Core Logic & Audio/Haptic Workflows
- Counter persistence, audio synth, and vibration feedback enhancements.

### Dzikir & Habits Engine
- Azkar presets, habit statistics, and streak calculation updates.

### Test & Verification
- Unit test suite (`npm test`): verified clean.
- Production compilation (`npm run build`): verified clean.

## [tasbihku-v1.17.0] - 2026-11-30

- **Highlight:** Migrated TasbihKu from universal `1px` strokes, dashed wireframes, divider hairlines, glows, and left-edge accent stripes to a stroke-free Material Design 3 Expressive and Apple HIG tonal surface hierarchy across both Emerald and Deep Emerald-Tinted Charcoal OLED themes.

### Specific UI & Component Changes
- **Stepped Surface Ladder & High-Contrast Fallback (`style.css`, `src/styles/{tokens.css,overrides.css,primitives-layout.css,primitives-overlays.css}`):** Rebalanced Emerald `surface-container-*` tokens (`#14201a`, `#1a2721`, `#23322b`, `#2c3d35`), upgraded `--md-sys-color-outline` to `#9ca8a1` (`4.67:1` WCAG AA contrast on `#2c3d35`), mapped `body.oled-mode` containers to deep emerald-tinted charcoal (`#0d1511`, `#131f19`, `#1b2b23`, `#23362c` over `#000000`), stripped `!important` `1px` modal/input borders in favor of elevated tonal wells with focus bottom indicators, removed borders from `.modal-box` and `.m3-toast`, and added `@layer overrides` (`prefers-contrast: more` and `forced-colors: active`).
- **Tasbih, Guided Dzikir & Custom Dzikir (`tasbih-{counter,dashboard,tabs}.css`, `dzikir-{guided,rows}.css`, `dzikir-{custom,editor,ai}.css`, `dzikir-{editor,share-ui}.js`):** Removed borders and vertical `::after` hairlines from `.btn-reset-tonal`, `.streak-badge`, `.mode-switcher`, `.apple-tab-view`, `.player-bottom-bar`, `.player-deck-btn-undo`, `.progress-track`, `.m3-chip-action`, `.custom-dzikir-empty-card`, `.editor-ai-card`, `.ai-feedback-banner`, and dynamic JS card/select strings; preserved single-ring `:focus-visible` outlines inside `#ai-dzikir-modal`.
- **Habit Tracker, Settings, About & Inline HTML (`habits-*.css`, `settings-{shell,menu,about,licenses,update}.css`, `index.html`):** Migrated `.habit-card`, `.routine-section`, `.day-circle`, `.day-chk-bubble`, `.calendar-picker-cell`, `.habit-filter-chip`, `.preset-btn`, `.habit-note-item`, `.habit-empty-card`, `.stacking-toast`, `.m3-segmented-control`, `.m3-slider`, `.about-*`, `.badge-*`, `.footer-version-btn`, `#install-prompt`, and inline `index.html` cards/left-stripes (`#player-translation`, modal toggle rows, `.calendar-picker-wrapper`) to borderless tonal fills while retaining strict M3 `2px` outlines on unchecked `.switch .slider` toggles and `3px` `:focus-visible` rings.

### Core Logic & Workflows
- Preserved all DOM IDs, command routing (`[data-cmd*]`), audio/haptic timing, and keyboard `:focus-visible` indicators; kept `settings-shell` switch track outline semantics unchanged.

### Dzikir & Habits Engine
- No changes to Tasbih counter logic, Azkar datasets, or habit streak/EMA scoring calculations.

### Test & Verification
- Added regression assertions in `tests/unit/architecture.test.js` covering Emerald/OLED surface tokens, `@layer overrides`, removal of `!important` modal input borders, and `.switch .slider` `2px` outline retention.
- Verified WCAG AA contrast (`contrast-check.py`: `4.67:1` to `13.13:1`), `npm run check` (`exit 0`), `npm test` (`15` files, `74` tests, `exit 0`), `npm run build` (`dist/assets/index.css` `84.38 kB` gz `<= 90 KB`), `npm run size` (`exit 0`), and headless Chromium across mobile (`390x844`) and desktop (`900x800`) in Emerald and OLED themes (`0` horizontal overflow, `0` uncaught JS errors).

## [tasbihku-v1.16.4] - 2026-11-30

- **Highlight:** Refactored `#page-menu` to an authentic Material Design 3 Expressive native mobile menu & preferences architecture with WCAG AA contrast parity, `>=44px` touch targets, grouped preference containers, and a live Arabic font-size preview slider.

### Specific UI & Component Changes
- **M3 Expressive Grouped Preferences & Pinned App Bar (`index.html`, `style.css`, `src/features/settings-shell/{settings-menu.css,settings-shell.css}`):** Replaced inline-styled floating `.btn-list-item` pills in `#page-menu` with a sticky Small Top App Bar (`title-large`, `48x48px` back button, `safe-area-inset-top` + `safe-area-inset-bottom`), `.menu-group` segmented preference rows (`20px` outer / `4px` inner radii, `2px` seam, zero hover card-lift on static rows), native `<button>` for `Statistik & Riwayat`, `<label>` hit-areas for toggle rows, `#sound-device-hint` tonal callout (removing decorative left border), `>=44px` `.m3-segment-pill` language buttons with initial `aria-pressed`, and WCAG AA contrast (`--md-sys-color-on-surface-variant`, removing `opacity: 0.6` dimming on setting descriptions).
- **Guided & Custom Dzikir Row Alignment (`src/features/dzikir-guided/dzikir-rows.css`, `src/features/dzikir-custom/{dzikir-custom.css,dzikir-editor.css,dzikir-list.js}`):** Styled Guided Dzikir rows as paired M3 split rows (`20px 6px 6px 20px` + `6px 20px 20px 6px` edit action), converted `.custom-dzikir-card-top` from `<div role="button">` to native `<button type="button">`, enforced `>=44px` targets on `.btn-tonal-mini`, `.m3-chip-action`, and `.m3-btn-action`, unified icons on `#icon-27` / `#icon-7`, and registered lazy bilingual chip strings (`dzikir_pages_count`, `dzikir_target_chip`) via `registerTranslations()`.

### Core Logic & Workflows
- **Arabic Font Slider Fill (`src/features/settings-shell/theme-settings.js`):** Synced `--slider-pct` in `updateArabicFontSize()` to drive the M3 active track fill alongside the live `.menu-arabic-preview` sample.

### Dzikir & Habits Engine
- No changes to Tasbih counter logic, guided/custom datasets, or Habit tracking behavior.

### Test & Verification
- Added unit tests in `src/features/settings-shell/settings-smoke.test.js` (`--slider-pct` sync) and updated `src/features/dzikir-custom/dzikir-custom.test.js` (native `<button>` + localized `#icon-27`/`#icon-7` chips).
- Verified `npm run check`, `npm test` (`15` files, `73` tests), `npm run build`, `npm run size`, and headless Chromium verification (`390x844` & `900x800`, Emerald & OLED, ID & EN, `0` horizontal overflow, `0` sub-44px targets at rest).

## [tasbihku-v1.16.3] - 2026-11-27

- **Highlight:** Fixed missed `beforeinstallprompt` and Service Worker `load` registration races at startup, added an accessible `"Install Application"` entry in Settings (`#install-app-row`), and added a platform-aware fallback install instructions pop-up modal.

### Specific UI & Component Changes
- **Install Banner & Settings Install Entry (`index.html`, `src/features/settings-shell/{settings-shell.css,settings-update.css}`):** Added `#btn-install-dismiss` alongside `>= 44px` action targets inside `#install-prompt` and added `#install-app-row` (`data-cmd="settings:install-app"`, hidden automatically in standalone mode) in `#page-menu` above `"About & Landing Page"`.

### Core Logic & Workflows
- **Synchronous Install Capture & SW Timing (`src/main.js`, `src/shared/system.js`):** Bound `captureInstallPrompt()` synchronously at module boot before `DOMContentLoaded` async initialization (`loadState()` and lazy feature imports), updated `initServiceWorker()` to register `./sw.js` immediately when `document.readyState === 'complete'`, and added `appinstalled` / standalone detection helpers (`isAppInstalled()`, `getDeferredInstallPrompt()`, `clearDeferredInstallPrompt()`, `dismissInstallBanner()`).
- **Unified Install Flow & Fallback Modal (`src/features/settings-shell/{app-installer.js,settings-shell.contract.js,settings-shell.feature.js}`, `CODEMAP.md`):** Registered `settings:install-app` and `settings:dismiss-install` with lazy bilingual `registerTranslations()` copy to keep `assets/index.js` within its 20 KB gzipped shell budget. Launches native `deferredPrompt.prompt()` when available and displays an M3 pop-up modal with iOS Safari or browser menu instructions when `beforeinstallprompt` is absent.

### Dzikir & Habits Engine
- No changes to Tasbih counter, Dzikir datasets, or Habit tracking behavior.

### Test & Verification
- Added 5 unit tests in `src/features/settings-shell/app-installer.test.js` covering SW registration when `readyState === 'complete'`, early `beforeinstallprompt`/`appinstalled` capture, native prompt accept/dismiss handling, browser/iOS fallback modal copy, and standalone hiding.
- Verified `npm run check`, `npm test` (`15` test files, `72` tests), `npm run build`, `npm run size`, and mobile browser inspection (`390x844`, ID/EN, Emerald/OLED, 0 uncaught JS errors).

## [tasbihku-v1.16.2] - 2026-11-27

- **Highlight:** Made `#app-version` in the Settings footer an interactive button that checks for Service Worker and cached app updates and lets users apply and reload into the latest version.

### Specific UI & Component Changes
- **Interactive Version Button (`index.html`, `src/styles/primitives-core.css`, `src/features/settings-shell/settings-update.css`, `style.css`):** Replaced `<span id="app-version">` in `.footer-watermark` with `<button type="button" id="app-version" class="footer-version-btn" data-cmd="settings:check-update">` featuring `#icon-18`, `#app-version-text`, and `#app-version-status` (`aria-live="polite"`). Scoped watermark dimming onto `.footer-made-with` so the interactive button and status retain full WCAG AA contrast across Emerald and OLED themes with `>= 44px` touch target and `prefers-reduced-motion` support.
- **Settings Layout & Spacing (`src/features/settings-shell/settings-shell.css`):** Added `flex-shrink: 0` on `#page-menu > *` to preserve section spacer heights above `"Settings"` and prevent row clipping, added `margin-top: 6px` above the `"Settings"` section heading, and constrained `.btn-list-item select` (`width: auto`, `max-width: 48%`, `min-height: 44px`, `margin-bottom: 0`) plus `#vibration-interval-row` flex gap/wrapping so `#select-vibration-interval` aligns cleanly without overlapping text.

### Core Logic & Workflows
- **App Update Checker (`src/features/settings-shell/app-updater.js`, `sw-probe.js`, `settings-shell.{contract,feature}.js`, `CODEMAP.md`):** Registered `settings:check-update` with lazy runtime bilingual copy (`registerTranslations`) to keep `assets/index.js` within its 20 KB gzipped shell budget. Handles unsupported environments, offline detection, re-entrant click guarding, Cache Storage / Service Worker `GET_VERSION` probing, initial-install vs true-update disambiguation, `SKIP_WAITING` + reload prompt modal, and `languageChanged` status synchronization.
- **Service Worker Lifecycle Hardening (`public/sw.js`, `src/shared/system.js`):** Configured `install` precaching with `{ cache: 'reload' }` for unhashed `/assets/*`, bypassed `/sw.js` and `no-store` fetches in `sw.js`, added `SKIP_WAITING` and `GET_VERSION` message handlers, set `{ updateViaCache: 'none' }` on registration, and added `setManualUpdateCheck()` to prevent duplicate update modals during manual checks.

### Dzikir & Habits Engine
- No changes to Tasbih counter, Dzikir datasets, or Habit tracking behavior.

### Test & Verification
- Added 9 unit tests in `src/features/settings-shell/app-updater.test.js` covering semver comparison, ID/EN status sync, unsupported/offline/error states, up-to-date toast, initial SW activation guard, update detection, cancel-then-retry, and `SKIP_WAITING` reload flow.
- Verified `npm run check`, `npm test` (`14` test files, `67` tests), `npm run build`, `npm run size`, and mobile browser verification (`390x844`) across Indonesian, English, Emerald, and OLED modes.

## [tasbihku-v1.16.1] - 2026-11-27

- **Highlight:** Fixed AI dhikr modal initial auto-scroll hiding the top request label/language selector and eliminated clipped double focus borders inside `.ai-modal-body`.

### Specific UI & Component Changes
- **AI Modal Layout & Focus Spacing (`src/features/dzikir-custom/dzikir-ai.css`):** Added `flex: 1 1 auto; min-height: 0; padding: 6px 10px 6px 6px` and `> * { flex-shrink: 0; }` on `.ai-modal-body`, scoped `.ai-lang-select` to `width: auto; margin-bottom: 0`, cleared inherited `24px` bottom margins from `primitives-layout.css` on `.ai-modal-body` inputs/textareas, and kept `:focus-visible` border at `--md-sys-color-outline-variant` so `reset.css`'s `3px` primary focus ring renders cleanly without a double green border.

### Core Logic & Workflows
- **Modal Scroll Preservation (`src/features/dzikir-custom/dzikir-ai.js`):** Reset `.ai-modal-body` `scrollTop = 0` on open and switched `#ai-dhikr-request` focus to `reqEl.focus({ preventScroll: true })` so the top label and prompt language selector remain visible when the dialog opens.

### Dzikir & Habits Engine
- No changes to prompt guardrails, JSON parsing, or custom dhikr persistence.

### Test & Verification
- Added `preventScroll: true` assertion in `src/features/dzikir-custom/dzikir-ai.test.js`.
- Verified `npm run check`, `npm test` (`13` files, `58` tests), `npm run build`, `npm run size`, and Playwright mobile screenshot inspection across Emerald and OLED themes (`exit 0`).

## [tasbihku-v1.16.0] - 2026-11-27

- **Highlight:** Added an AI Dhikr Prompt & Accept assistant inside Custom Dhikr ("Create New" / custom editor) so users can generate a strict, copy-ready prompt for any AI chatbot and paste the verified result back into TasbihKu.

### Specific UI & Component Changes
- **Create New AI Card & Modal (`index.html`, `src/features/dzikir-custom/dzikir-ai.css`, `dzikir-ai.i18n.json`, `dzikir-editor.js`):** Added `#editor-ai-card` inside `#page-editor` (shown when creating new or editing custom dhikr, hidden for guided presets) and `#ai-dzikir-modal` featuring a request input, prompt language selector (`ID`/`EN`), readonly copyable prompt preview, paste area, inline alert banner (`#ai-dhikr-feedback`), keyboard `Escape` support, focus-visible rings, and `>= 44px` touch targets in `@layer features`.

### Core Logic & Workflows
- **Lazy Command Wiring & Module Caching (`src/features/dzikir-custom/dzikir-custom.contract.js`, `dzikir-custom.feature.js`, `CODEMAP.md`):** Registered `dzikir:open-ai`, `dzikir:close-ai`, `dzikir:ai-update-prompt`, `dzikir:ai-copy-prompt`, and `dzikir:ai-accept` with cached lazy module loading (`withAi`) and lazy `registerTranslations()` inside `dzikir-ai.js` so `assets/index.js` remains under the `20 KB` gzipped shell budget.
- **Accept Flow (`src/features/dzikir-custom/dzikir-ai.js`):** Validates pasted AI responses, displays clear inline/toast errors for unverified or incomplete outputs without closing the modal, replaces the blank initial scaffold when creating a new dhikr (or appends pages to populated sessions), and re-renders the editor for user review and saving.

### Dzikir & Habits Engine
- **Authentic-Source Guardrailed Prompt & Validator (`src/features/dzikir-custom/dzikir-ai-prompt.js`):** Built bilingual (`id`/`en`) prompts with `<user_request>` delimiters requiring exclusive reliance on the Quran, authentic Hadith (`Sahih`/`Hasan`), authentic *athar*, and *ijma'* of the *Salaf* scholars while banning weak/fabricated narrations, invented supplications, or ungrounded counts, plus fail-closed `{"status":"unverified"}` handling and mandatory per-page `reference` validation in `parseAndValidateAiResponse()`.

### Test & Verification
- Added 6 unit & DOM workflow tests in `src/features/dzikir-custom/dzikir-ai.test.js`.
- Verified `npm run check`, `npm test` (`13` test files, `58` tests), `npm run build`, `npm run size` (`assets/index.js` `20.19 kB` gz, `assets/index.css` `83.09 kB` gz, `assets/dzikir-ai.js` `4.29 kB` gz), and headless Playwright verification across Emerald and OLED mobile viewports (`390x844`, `0` console/page errors).

## [tasbihku-v1.15.2] - 2026-11-27

- **Highlight:** Fixed the Settings language segmented switcher (`ID` / `EN`) failing silently on click due to empty `HTMLButtonElement.value` shadowing `data-arg` in `dom-bridge.js`, enabled immediate language persistence, synced `aria-pressed`, and preserved active mode labels after `languageChanged`.

### Specific UI & Component Changes
- **Language Segmented Switcher & Mode Labels (`src/shared/i18n.js`, `src/features/settings-shell/shell-modes.js`, `settings-shell.feature.js`):** Added `aria-pressed` synchronization alongside `.active` on `#lang-btn-id` and `#lang-btn-en`, and added `syncLocalizedModeLabels()` on `languageChanged` so Habit Settings (`#menu-page-title`), Stopwatch, and Timer labels (`#dashboard-mode-title`, `#dashboard-main-label`, `#dashboard-reset-btn`) stay localized for the active mode instead of resetting to Tasbih/Counting defaults.

### Core Logic & Workflows
- **DOM Bridge Argument Extraction (`src/app/dom-bridge.js`):** Scoped `payload.value` capture in `extractArg()` to value-bearing form controls (`INPUT`, `SELECT`, `TEXTAREA`) excluding button types (`button`, `submit`, `reset`, `checkbox`) so `<button data-cmd="..." data-arg="...">` elements no longer emit `value: ""` to shadow `arg`.
- **Language Command & Immediate Persistence (`src/features/settings-shell/settings-shell.feature.js`, `src/shared/i18n.js`):** Updated `settings:set-language` handler resolution to `p?.arg ?? (p?.value || undefined) ?? p?.language ?? p`, and switched `setLanguage()` to `updateState({ language: lang }, true)` so `tasbihKuBootPrefs` and IndexedDB persist immediately on switch.

### Dzikir & Habits Engine
- No changes to guided/custom dzikir payloads or habits core metrics; `languageChanged` continues re-rendering custom dzikir lists, habits, stats, streaks, and active player view.

### Test & Verification
- Added unit and integration regression coverage in `tests/unit/dom-bridge.test.js` and `src/features/settings-shell/settings-smoke.test.js`.
- Verified `npm run check`, `npm test` (`12` test files, `52` tests), `npm run build`, and `npm run size` (`exit 0`).

## [tasbihku-v1.15.1] - 2026-11-27

- **Highlight:** Repository cleanup, dead code/CSS pruning, `.geminiignore` FinOps filtering, CI structural/size enforcement, and durable AI-context optimization (`AGENTS.md`, `.agents/PROJECT_MAP.md`, `.agents/rules/context-optimization.md`).

### Specific UI & Component Changes
- **Dead CSS Removal (`src/features/habits-ui/habits-sections.css`):** Removed 69 lines of orphaned legacy archived-habit rules (`.archived-habits-section`, `.archived-habit-card`, `.archived-habit-info`, `.archived-btn`, and duplicate `.archived-actions`) superseded by `habits-archived-toast.css`.

### Core Logic & Audio/Haptic Workflows
- **Shell Pruning (`src/app/command-bus.js`, `src/app/feature-registry.js`, `src/app/slots.js`):** Removed zero-caller exports and hooks (`interceptCommand`, `getRegisteredFeatures`, `getTopModal`).
- **Tasbih Modal Helper Deduplication (`src/features/tasbih-counter/tasbih-counter.logic.js`, `tasbih-counter.timers.js`):** Exported shared `notifyShowModal` from `.logic.js` and removed duplicate definition in `.timers.js`.
- **Service Worker Header (`public/sw.js`):** Updated stale `app.js` version-note comment to reference `src/app/version.js` and `scripts/bump-version.js`.

### Dzikir & Habits Engine
- **Habits Cleanup (`src/features/habits-core/habits-dates.js`, `src/features/habits-ui/habits-progress.js`):** Removed dead `isHabitSkippedOn` and unused `setActiveHabitFilter`; replaced duplicate local date string formatting in `renderStats()` with `core.getLocalDateString(d)`.

### Repository Hygiene & AI Context
- **Cleanup & Config Reconciliation:** Removed redundant `.agents/harness-snapshot/` (`305L`) and stale `docs/CONTEXT_OPTIMIZATION.md` (`56L`), pruned obsolete generator ignores in `.gitignore`, added `.env.example`, updated `CONTRIBUTING.md`, and wired `npm run check` + `npm run size` into `.github/workflows/ci.yml`.
- **AI Navigation & Token Rules:** Added `.geminiignore`, `.agents/PROJECT_MAP.md` (JIT index), `.agents/rules/context-optimization.md` (KV-cache prefix stability, 70–80% compaction handoff, scratchpad offloading, token-lean density, and preservation boundaries), consolidated pre-v1.15.0 logs into `.agents/archive/agent-progress.202610.md`, and streamlined root `AGENTS.md`.

### Test & Verification
- `npm run check`, `npm test` (`11` test files, `48` tests), `npm run build`, and `npm run size` verified passing (`exit 0`).

## [tasbihku-v1.15.0] - 2026-11-21

- **Highlight:** Hybrid Feature-Sliced Vanilla JS Architecture alignment: decomposed legacy monolithic modules and styles into depth-1 isolated feature slices (`<=200L`/file), declarative `[data-cmd]` delegation over `command-bus.js`, `@layer` CSS cascade with `oklch()`/`color-mix()` seed tokens, split boot/IndexedDB persistence, automated structural/bundle budget gates, and service worker chunk precache injection.

### Specific UI & Component Changes
- **Declarative Command Delegation (`index.html`, `src/app/dom-bridge.js`):** Replaced all 88 inline `onclick=` / `onchange=` / `oninput=` handlers and `window.*` bindings with unified `[data-cmd]`, `[data-cmd-change]`, `[data-cmd-input]`, `[data-arg]`, `[data-arg2]`, and `[data-stop-prop]` delegation while preserving every element ID, ARIA role, keyboard tablist navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`), Space/Enter/KeyR/Ctrl+Z shortcuts, and edge-guarded swipe/long-press gestures.
- **Layered CSS Architecture & Seed Tokens (`style.css`, `src/styles/*`, `src/features/*/*.css`):** Stripped `3,353L` `style.css` and inline `<style>` from `index.html` into an `@layer reset, tokens, primitives, features, overrides` manifest backed by seed tokens (`--seed-hue`, `--seed-chroma`, `--radius-base`, `--density`, `--font-scale`, `--motion-scale`), `@supports (color: oklch(...))` surface generation, Material 3 hex fallbacks, `.oled-mode`, and 18 isolated `@layer features` CSS modules.
- **Modal History Swap Safety (`src/app/slots.js`, `src/features/habits-ui/habits-detail.js`, `habits-modal.js`):** Added `swapModal()` + `history.replaceState()` for modal-to-modal transitions (`habit-detail-modal` -> `habit-modal` -> `modal-overlay`), eliminating asynchronous Chromium `history.back()`/`popstate` navigation races.
- **Localized Linked-Dzikir Picker (`src/features/habits-ui/habits-modal-form.js`):** Fixed `[object Object]` option labels in `#habit-input-linked-dzikir` by resolving Azkar/custom names through `getLocalizedText()`.

### Core Logic & Audio/Haptic Workflows
- **App Shell & Capability Registry (`src/app/`, `src/main.js`, `vite.config.js`):** Introduced `command-bus.js`, `feature-registry.js` (dynamic `import()` + 1x retry + `vite:preloadError` guard), `slots.js`, `version.js` (updated `scripts/bump-version.js` target), and reduced `src/main.js` from `647L` to a thin `55L` shell (`dist/assets/index.js` cut from `55.34 kB` to `19.50 kB` gz). Added `swPrecacheManifestPlugin()` in `vite.config.js` to inject all generated `dist/assets/*.js|css` chunks into `dist/sw.js` `urlsToCache`.
- **Split Storage & Cross-Tab Sync (`src/shared/storage.js`, `store.js`, `store-migrate.js`):** Limited `localStorage` to `<= 1KB` boot preferences (`tasbihKuBootPrefs`), promoted IndexedDB (`tasbihKuState`) as primary storage with automatic one-time legacy `localStorage` migration, and added `BroadcastChannel('tasbihku_state_sync')` live synchronization.

### Dzikir & Habits Engine
- **Six Isolated Feature Slices (`src/features/`):** Decomposed monoliths into `tasbih-counter`, `dzikir-guided` (extracted `wirid.data.json`, `pagi.data.json`, `petang.data.json` + 60ms-debounced player), `dzikir-custom` (lazy editor, Azkar library, share codec & UI), `habits-core` (pure dates, EMA strength, Istiqamah grace streaks, CSV export exposed via `habitsCore` capability), `habits-ui` (cards, drag/drop, modals, calendar, reminders, lazy heatmap/trend charts), and `settings-shell` (router, theme/OLED/audio/vibration toggles, backup/restore).
- **Domain-Split i18n (`src/shared/i18n.js`, `i18n-core.json`, `src/features/*/*.i18n.json`):** Partitioned 375 bilingual keys per locale (`id`/`en` parity) into core + 7 feature JSON bundles (`<= 150L` each) loaded via `import.meta.glob`.
- **Automated Structural & Size Gates (`scripts/check.mjs`, `scripts/codemap.mjs`, `size.config.json`, `CODEMAP.md`, `docs/ARCHITECTURE.md`):** Enforces `<=200L` JS/CSS files, `<=60L` 0-import `*.contract.js` manifests, `<=150L` i18n parity JSONs, zero barrels/cycles, zero `window.<fn>=` globals, zero raw `localStorage` outside `storage.js`, and bundle gzip ceilings (`<=20KB` JS shell, `<=90KB` CSS shell, `<=40KB` lazy chunks).

### Test & Verification
- **Unit & Architecture Suite (`npm test`):** `48/48` tests passing across `11` test files (`vitest run src/ tests/unit/ --pool=forks`, exit code `0`).
- **Structural & Bundle Gates (`npm run check && npm run size && npm run codemap`):** Full repo structural audit (`CHECK PASS scope=full exit=0`), bundle size audit (`CHECK PASS scope=--size exit=0`), and `CODEMAP.md` (`12L`).
- **Production Compilation (`npm run build`):** `79` modules transformed cleanly (`dist/index.html` `17.55 kB` gz, `dist/assets/index.css` `82.72 kB` gz, `dist/assets/index.js` `19.50 kB` gz, `dist/sw.js` `CACHE_NAME = 'tasbihku-v1.15.0'` with all `dist/assets/*.js|css` precached; exit code `0`).

## [tasbihku-v1.14.4] - 2026-10-18

- **Highlight:** Refined native mobile state management, history unwinding, edge gesture collision protection, and centralized active modal stack to deliver an authentic native app experience without browser navigation artifacts or history trapping.

### Specific UI & Component Changes
- **Centralized Active Modal Stack (`src/ui/router.js`):** Implemented `activeModalStack` with `registerModalOpen`, `registerModalClose`, and `hasActiveModals`. All 10 application dialogs and bottom sheets (`number-input-modal`, `time-input-modal`, `habit-modal`, `habit-detail-modal`, `habit-log-modal`, `library-modal`, `custom-azkar-modal`, `share-dzikir-modal`, `receive-dzikir-modal`, and generic `modal-overlay`) now register in a unified LIFO modal stack.
- **Back-Gesture Modal Interception (`src/ui/router.js`):** Configured global `popstate` listener to intercept mobile edge back-swipes and Android hardware back actions whenever modals are open. Dismisses only the topmost modal in place without tearing down or navigating the underlying page.
- **Zero-Flicker Native Transitions (`src/ui/router.js` & `style.css`):** Removed the legacy 50ms blank screen timeout in `showPage()`. Switched to instantaneous `.page.active` toggling and removed the 50ms entrance delay from `.page.active` transition CSS, eliminating screen flashing during page transitions.
- **Dynamic Viewport & Overscroll Containment (`style.css`):** Configured `height: 100dvh; min-height: -webkit-fill-available; overscroll-behavior: none;` on `html`, `body`, and `#app`. Added `overscroll-behavior-y: contain; -webkit-overflow-scrolling: touch;` on `.page` to prevent pull-to-refresh accidents and mobile browser URL bar layout shifts.
- **Edge Gesture Guard (`src/main.js`):** Added an edge protection threshold (`touchStartX < 35px`) in `handleSwipeGesture` on `#page-player`, preventing OS edge back navigation swipes from colliding with and accidentally triggering counter `playerUndo()`.
- **Player Navigation Action (`index.html`):** Updated player top-bar back button to invoke `goBack(window.playerSourcePage || 'page-menu')` with localized `data-i18n-aria="btn_back"`.

### Core Logic & Audio/Haptic Workflows
- **History Trap Resolution (`src/modules/dzikir.js`):** Fixed the critical history trapping bug where completing a dzikir sequence or exiting the custom editor pushed duplicate `page-menu` entries forward onto the browser history stack. Celebration modal dismissal now invokes `goBack(playerSourcePage || 'page-menu')` and editor save/restore invokes `goBack('page-menu')`, properly unwinding the history stack so subsequent mobile back gestures return directly to the caller (e.g., Dashboard).
- **Dynamic Caller Tracking (`src/modules/dzikir.js`):** Added `playerSourcePage` tracking in `startPlayer()` to dynamically capture whether the dzikir player was launched from the Dashboard (`page-dashboard`) or Settings (`page-menu`), guaranteeing an accurate return path on completion.
- **Idempotent Page Routing (`src/ui/router.js`):** Hardened `showPage()` to check if the target page is already `.page.active`, preventing redundant DOM mutations and duplicate history pushes.

### Dzikir & Habits Engine
- **Seamless Habit & Sequence Flow:** Preserved all automated habit tracking, streak increments, and stacking celebration toast notifications upon sequence completion while ensuring history navigation correctly pops back to the originating screen.

### Test & Verification
- **Unit Test Suite (`npm test`):** Added 11 new comprehensive unit tests in `tests/unit/router.test.js` and `tests/unit/dzikir.test.js` validating `activeModalStack` registration, popstate modal dismissal without page changes, idempotent routing, and history unwinding on dzikir completion/editor saves. 122/122 unit tests passing across all 5 test files.
- **Production Compilation (`npm run build`):** Verified clean production compilation with Vite; 25 modules transformed into optimized bundles with 0 errors.

## [tasbihku-v1.14.3] - 2026-10-18

- **Highlight:** Refined Material 3 Expressive layout and responsive behavior for compact mobile viewports (e.g., Redmi Note 10s ~360–392px logical width), resolving segmented control wrapping/clipping, streamlining custom dzikir header action buttons, and enhancing vector metadata chip rendering.

### Specific UI & Component Changes
- **Non-Wrapping M3 Settings Item (`style.css`):** Refactored `.m3-setting-item` to enforce strict single-row alignment (`flex-direction: row; flex-wrap: nowrap; justify-content: space-between; align-items: center; overflow: hidden; padding: 14px 20px; box-sizing: border-box;`). Sized `.m3-setting-text` with `flex: 1 1 auto; min-width: 0; padding-right: 8px;`, ensuring setting title and description flow naturally without forcing trailing interactive controls into a wrapped second row.
- **Compact Segmented Control (`style.css`):** Updated `.m3-segmented-control` with `flex-shrink: 0; padding: 3px; gap: 2px;` and refined `.m3-segment-pill` (`padding: 6px 12px; min-width: 36px; font-size: 0.82rem; font-weight: 700; line-height: 1;`), eliminating vertical slicing or container clipping down to 320px viewports while retaining accessible touch response.
- **Streamlined Custom Dzikir Header Buttons (`index.html`):** Removed duplicate `+` strings from action chip labels in `.m3-chip-action` and `.m3-btn-action` (from `+ + Buat Baru` and `📥 + Terima Dzikir` to clean vector icon + text: `[📥 Terima]` and `[+ Buat Baru]`), preventing header wrapping and horizontal crowding on compact displays.
- **Crisp Outlined Metadata Chips (`src/modules/dzikir.js`):** Replaced legacy solid black SVG glyphs with high-contrast outlined vector icons (`stroke="currentColor" stroke-width="2"`) for page count and target bullseye chips, preventing solid block rendering artifacts across OEM Android webviews.

### Core Logic & Audio/Haptic Workflows
- **Synchronized Language Controls:** Maintained strict backward compatibility for `#select-language` `<select>` DOM element change events while driving active pill states. Preserved Web Audio synthesis, haptic feedback profiles, and counter persistence across viewports.

### Dzikir & Habits Engine
- **Header Action Localization (`src/core/i18n.js`):** Registered `btn_header_receive` ("Terima" / "Receive") and `btn_header_create` ("Buat Baru" / "Create New") across Indonesian and English dictionaries to maintain clean button labels without hardcoded or duplicate glyph strings.

### Test & Verification
- **Unit Test Suite (`npm test`):** Verified full test suite; 111/111 unit tests passing across all 5 test files (`dzikir.test.js`, `dzikir-share.test.js`, `habits.test.js`, `sound.test.js`, `store.test.js`).
- **Production Compilation (`npm run build`):** Vite production bundle compiled cleanly with 25 modules transformed (0 errors).

## [tasbihku-v1.14.2] - 2026-10-18

- **Highlight:** Resolved dhikr-sharing translation serialization bug where multi-language translation objects (`{ id, en }`) were coerced into `"[object Object]"` strings during URL/Base64 encoding and preview/playback.

### Specific UI & Component Changes
- **Receive Modal Preview Localization (`src/modules/dzikir.js`):** Updated `showReceivePreview()` card rendering to dynamically resolve translations via `getLocalizedText(p.translation, state.language || 'id')` instead of directly binding `p.translation` to `textContent`, completely preventing raw `[object Object]` nodes from rendering.
- **Dzikir Player Translation Defense (`src/modules/dzikir.js`):** Hardened `getLocalizedText()` to proactively intercept and strip literal `"[object Object]"` strings from legacy payloads or cached states, ensuring pristine typography in `#player-translation`.

### Core Logic & Audio/Haptic Workflows
- **Non-Coercive Object Serialization (`src/modules/dzikir.js`):** Refactored `encodeDzikirPayload()` to preserve nested `{ id, en }` translation and reference structures without calling `String(p.translation)`. Now safely trims and preserves both Indonesian and English translation fields into the portable Base64 URL token.
- **Comprehensive Payload Validation & Sanitization (`src/modules/dzikir.js`):** Updated `validateDzikirPayload()` to recognize object-based translations as valid page content, sanitizing both `id` and `en` strings up to 1000 characters.
- **Canonical ID & State Regeneration (`src/modules/dzikir.js`):** Normalized incoming translations in `regenerateDzikirIds()` into standard `{ id, en }` records so that imported sequences are immediately compatible with both `#page-player` and `#page-editor` without data corruption.

### Dzikir & Habits Engine
- **Full Multi-Language Preservation:** Shared custom dhikrs originating from presets or library additions (such as *Doa Kemudahan Hisab*) maintain their authentic Indonesian and English translations across receiver devices.

### Test & Verification
- **Unit Test Suite (`npm test`):** Added comprehensive regression tests in `tests/unit/dzikir-share.test.js` covering multi-language object translation encoding/decoding roundtrip, validation sanitization, canonical ID regeneration, `getLocalizedText` object guarding, and headless DOM preview rendering. 111/111 passing across 5 test suites.
- **Production Compilation (`npm run build`):** Vite production bundle compiled cleanly with 25 modules transformed (0 errors).

## [tasbihku-v1.14.1] - 2026-10-18

- **Highlight:** Refined Custom Dzikir and Language Selection to adhere to Material 3 Expressive principles on Pixel 9 Pro viewports, resolving card squishing, text clipping, and unstyled form controls.

### Specific UI & Component Changes
- **Full-Width Custom Dzikir M3 Card (`src/modules/dzikir.js`, `style.css`):** Replaced the horizontally cramped 4-element flex row with a full-width `.custom-dzikir-card` matching Wirid Harian cards. Built an interactive top card surface (`.custom-dzikir-card-top`) that triggers `startPlayer('custom', item.id)` on tap/Enter, accompanied by an M3 circular tonal play badge (`.custom-dzikir-play-badge`).
- **Metadata Assist Chips (`src/modules/dzikir.js`, `style.css`):** Formatted custom sequence properties into tonal pill chips (`.custom-dzikir-meta-chip`) showing page count and total target count without text crowding.
- **Dedicated Bottom Action Toolbar (`src/modules/dzikir.js`, `style.css`):** Integrated a bottom action dock (`.custom-dzikir-toolbar`) with 40px circular tonal buttons for Share (`btn-tonal-mini`), Edit (`btn-tonal-mini`), and Delete (`btn-danger-mini` with soft error tonal background), featuring `e.stopPropagation()` to prevent unintended playback triggers.
- **M3 Illustrated Empty State (`src/modules/dzikir.js`, `style.css`):** Introduced `.custom-dzikir-empty-card` with an icon, bilingual friendly guidance, and an M3 filled tonal button (`+ Buat Baru`) when no custom sequences exist.
- **Section Header Action Chips (`index.html`, `style.css`):** Upgraded "+ Terima Dzikir" to an M3 Assist Chip (`.m3-chip-action`) with `#icon-35` icon, and "+ Buat Baru" to an M3 Filled Tonal Button (`.m3-btn-action`).
- **M3 Expressive Segmented Control for Language (`index.html`, `style.css`):** Replaced the unstyled native HTML `<select>` with a tactile M3 Segmented Button Group (`.m3-segmented-control`) containing `#lang-btn-id` and `#lang-btn-en` pill buttons with active filled container highlights and spring motion.
- **Anti-Clipping Responsive Settings Layout (`style.css`, `index.html`):** Restructured `#language-setting-row` with `.m3-setting-item`, `.m3-setting-text`, and flexible wrapping to eliminate vertical text slicing on mobile viewports.

### Core Logic & Audio/Haptic Workflows
- **Dual-Layer Language Synchronization (`src/core/i18n.js`):** Enhanced `applyTranslations()` to synchronously toggle active classes on `.m3-segment-pill` elements while simultaneously keeping the hidden `<select id="select-language">` in sync for 100% backward compatibility with external handlers and DOM events.
- **Keyboard & Accessibility Affordance (`src/modules/dzikir.js`):** Attached `role="button"`, `tabindex="0"`, aria labels, and `keydown` (Enter / Space) listeners to custom dzikir card surfaces.

### Dzikir & Habits Engine
- **Localization Expansion (`src/core/i18n.js`):** Added `custom_empty_hint` translation strings across Indonesian and English dictionaries.

### Test & Verification
- **New Unit Tests (`tests/unit/dzikir.test.js`):** Added unit test assertions verifying `.custom-dzikir-empty-card` rendering on empty state, full-width `.custom-dzikir-card` structure, metadata chips, play badge, and toolbar action buttons.
- **Full Test Suite (`npm test`):** 106/106 unit tests passing across 5 test files (100% pass rate).
- **Production Build (`npm run build`):** Clean compilation, 25 modules transformed into production assets in ~490ms with 0 errors.

## [tasbihku-v1.14.0] - 2026-10-18

- **Highlight:** Added "Share Dhikr" and "Receive Dhikr" feature allowing users to share custom multi-page dhikr sequences via URL-safe UTF-8 Base64 deep-linking, Web Share API, clipboard copying, and a dedicated Material 3 preview modal with collision-free local state ingestion.

### Specific UI & Component Changes
- **Share Button on Custom Dzikir Rows (`src/modules/dzikir.js`):** Integrated a dedicated share icon button (`<use href="#icon-34"></use>`) into each custom dzikir row in `renderCustomList()`, positioned seamlessly adjacent to the Edit and Delete buttons.
- **Header "+ Terima Dzikir" Button (`index.html`):** Added a prominent "+ Terima Dzikir" header action in the Custom Dzikir section (`#page-menu`), featuring `<use href="#icon-35"></use>` for instant access to the receive modal.
- **Dedicated Share Modal (`#share-dzikir-modal` in `index.html`):** Implemented an M3 modal dialogue providing both a full shareable deep-link URL and raw token display with one-click copy buttons, auto-triggered when Web Share API is unsupported or dismissed.
- **Dedicated Receive Modal (`#receive-dzikir-modal` in `index.html`):** Built a dual-view M3 modal container featuring:
  - *Input View:* Multi-line textarea for pasting shared URLs, raw tokens, or entire WhatsApp/Telegram message texts.
  - *Preview View:* Summary header showing title, page count, and total target count, alongside a scrollable card list previewing each page's Arabic text, Latin transliteration, translation, and target repetitions.
- **SVG Symbol Defs (`index.html`):** Appended `icon-34` (standard Material share glyph) and `icon-35` (download/inbox receive glyph) to the optimized SVG symbols library.
- **Bilingual i18n Localization (`src/core/i18n.js`):** Registered 19 new translation keys in Indonesian and English for all share and receive labels, modals, placeholders, preview badges, and toast messages.
- **ESC Key Dismiss Handler (`src/ui/router.js`):** Registered both `#share-dzikir-modal` and `#receive-dzikir-modal` with the central ESC keyboard listener.

### Core Logic & Audio/Haptic Workflows
- **Portable UTF-8 Base64 Serialization (`src/modules/dzikir.js`):** Implemented `encodeDzikirPayload` and `decodeDzikirPayload` using native `TextEncoder` and `TextDecoder` to guarantee lossless Arabic character preservation and diacritics integrity without character encoding corruption.
- **Resilient URL & Message Extractor (`src/modules/dzikir.js`):** Developed `extractDzikirPayloadFromInput` to defensively extract tokens from `#dzikir=...`, `?dzikir=...`, raw base64 tokens, or mixed-text messaging blocks (e.g. WhatsApp shares).
- **Deep-Link Lifecycle & Hash Cleansing (`src/main.js`):** Wired `#dzikir=` and `?dzikir=` deep-link interceptors into `handleHashRouting()`, immediately cleansing the URL via `history.replaceState` to prevent re-prompting on browser reloads.
- **Collision-Free ID Regeneration (`src/modules/dzikir.js`):** Implemented `regenerateDzikirIds` to generate fresh timestamp-based IDs (`Date.now() + index + 1`) for imported dzikir sequences and all constituent pages, preventing ID collisions with existing user data.
- **Strict Schema Bounds & Sanitization (`src/modules/dzikir.js`):** Enforced defensive validation limits: titles capped to 100 characters, pages capped between 1 and 50, targets clamped between 1 and 99,999, and text rendering constrained to `textContent` for XSS immunity.

### Dzikir & Habits Engine
- **Custom Dzikir Collection Expansion:** Enabled frictionless peer-to-peer sharing and adoption of personalized dzikir routines created in TasbihKu while preserving the app's 100% offline-first local state architecture.

### Test & Verification
- **New Unit Test Suite (`tests/unit/dzikir-share.test.js`):** Added 16 comprehensive unit tests covering round-trip serialization, Arabic UTF-8 preservation, deep-link parameter extraction, WhatsApp text extraction, schema validation, clamped targets, and collision-free ID regeneration.
- **Full Test Suite (`npm test`):** 104/104 unit tests passing across 5 test suites (100% pass rate).
- **Production Compilation (`npm run build`):** Clean Vite compilation; 25 modules transformed into production bundle with 0 errors.

## [tasbihku-v1.13.1] - 2026-10-03

- **Highlight:** Expanded the guided post-prayer wirid dataset (`wiridReadings`) from 7 incomplete recitations to 14 canonical Sunnah narrations adhering to *Hisnul Muslim* (Chapter 25) with full untruncated Ayat Kursi, Al-Mu'awwidhat (3 Quls), complete Tahlil narrations, and closing supplications, supported by store migration `guidedDataVersion: 3` and 88 unit tests.

### Specific UI & Component Changes
- **Recitation Viewport Integration (`src/modules/dzikir.js`):** Connected the 14-item `wiridReadings` canonical dataset to `#page-player`, utilizing the docked scrolling viewport (`#player-scroll-viewport`) and fixed bottom repetition bar (`#player-bottom-bar`) to allow comfortable full-verse scrolling of untruncated Ayat Kursi and Surah recitations without occluding repetition controls or the primary TAP FAB.
- **Tashkeel & Diacritic Typography:** Formatted all 14 Arabic recitations with complete Tashkeel/harakat and proper verse stop glyphs (`۝`), verified against Amiri font rendering and `line-height: 1.8` line spacing to prevent diacritic clipping.

### Core Logic & Audio/Haptic Workflows
- **Store Hydration Migration v3 (`src/core/store.js`):** Incremented `DEFAULT_STATE.guidedDataVersion` to `3` and added a defensive client storage migration that automatically purges stale, incomplete legacy wirid arrays (`rawState.guidedData.wirid.length <= 7`) while strictly preserving any customized user lists.
- **Store Default State Export (`src/core/store.js`):** Exported `DEFAULT_STATE` to provide centralized immutable state contract inspection for modules and automated test harnesses.
- **Service Worker Cache Rotation (`public/sw.js`):** Incremented offline application cache bucket to `tasbihku-v1.13.1` to force immediate Service Worker invalidation and asset freshness across installed PWAs.

### Dzikir & Habits Engine
- **Canonical 14-Item Post-Prayer Dataset (`src/modules/dzikir.js`):**
  1. *Istighfar* (3x, HR. Muslim no. 591)
  2. *Allahumma Antas Salam* (1x, HR. Muslim no. 591)
  3. *Tahlil & Qadar / Al-Mughirah bin Syu'bah* (1x, HR. Al-Bukhari no. 844, Muslim no. 593)
  4. *Tahlil & Ikhlas / Abdullah bin Az-Zubair* (1x, HR. Muslim no. 594)
  5. *Tasbih (Subhanallah)* (33x, HR. Muslim no. 597)
  6. *Tahmid (Alhamdulillah)* (33x, HR. Muslim no. 597)
  7. *Takbir (Allahu Akbar)* (33x, HR. Muslim no. 597)
  8. *Tahlil Penggenap 100* (1x, HR. Muslim no. 597)
  9. *Ayat Kursi (Full 50-word verse, untruncated)* (1x, HR. An-Nasa'i As-Sunan Al-Kubra no. 9928, disahihkan Ibnu Hibban & Al-Albani)
  10. *Surah Al-Ikhlas* (1x, HR. Abu Daud no. 1523, An-Nasa'i no. 1336)
  11. *Surah Al-Falaq* (1x, HR. Abu Daud no. 1523, An-Nasa'i no. 1336)
  12. *Surah An-Nas* (1x, HR. Abu Daud no. 1523, An-Nasa'i no. 1336)
  13. *Doa Mu'adz bin Jabal (Allahumma a'inni 'ala dzikrika...)* (1x, HR. Abu Daud no. 1522, An-Nasa'i no. 1303)
  14. *Doa Ilmu Nafi' (Khusus Ba'da Shalat Subuh)* (1x, HR. Ibnu Majah no. 925, Ahmad 6/294)
- **Bilingual Localization & Authentic References:** Provided full Indonesian and English translations alongside verified Hadith citations for every recitation item.

### Test & Verification
- **Unit Test Suite Expansion (`tests/unit/dzikir.test.js`):** Added 5 new test specifications asserting schema completeness across all 14 items, presence of untruncated Ayat Kursi, presence of Al-Mu'awwidhat (3 Quls) with `target: 1`, presence of Tahlil variations and Du'as, and `DEFAULT_STATE.guidedDataVersion === 3`.
- **Vitest Suite (`npm test`):** 88/88 unit tests passing across 4 test suites (100% pass rate).
- **Production Compilation (`npm run build`):** Verified clean Vite compilation; 25 modules transformed into production bundle with 0 errors.

## [tasbihku-v1.13.0] - 2026-10-02

- **Highlight:** Added a comprehensive Open Source Licenses & Attributions section to both `README.md` and the in-app About page (`tasbihku.web.app/about` / `#page-about`), honoring all open-source libraries, typefaces, iconography, design systems, soundpacks, and sacred text sources used in the project with Material 3 responsive styling and complete bilingual (ID/EN) internationalization.

### Specific UI & Component Changes
- **About Page Open Source Section (`index.html`):** Injected `.about-licenses-section` and `.about-licenses-container` into `#page-about` featuring dedicated cards for `idb-keyval`, Google Sans Flex & Code, Amiri & Amiri Quran, Material Design 3, Google Material Symbols, Lucide Icons, GitHub Octicons, Mechvibes Soundpack, and Vite/Vitest/Playwright tooling.
- **M3 License Badges & Responsive Grid (`style.css`):** Declared CSS rules for `.about-licenses-container` (auto-fit responsive grid with 280px minimum column width), `.about-license-item` tonal cards with M3 surface elevation and hover states, and semantic license badge chips (`.badge-apache`, `.badge-ofl`, `.badge-mit`, `.badge-isc`, `.badge-cc`, `.badge-heritage`) with distinct color themes.
- **Documentation Overhaul (`README.md`):** Restructured and expanded the license and acknowledgments section into a comprehensive, multi-table breakdown categorizing runtime dependencies, typography & fonts, design system & iconography, audio assets, developer & testing tooling, and sacred Hadith sources.

### Core Logic & Audio/Haptic Workflows
- **PWA Cache Invalidation (`public/sw.js`):** Bumped cache name to `tasbihku-v1.13.0` to force Service Worker invalidation on client browsers and installed PWAs.
- Preserved core counter state, audio synthesis, and haptic vibration engine invariants with zero regressions.

### Dzikir & Habits Engine
- **i18n Translation Dictionary Expansion (`src/core/i18n.js`):** Added 20 new localization keys across Indonesian and English dictionaries (`about_licenses_title`, `about_licenses_subtitle`, `about_license_category_*`, `about_license_*_desc`), ensuring seamless language switching without raw English or Indonesian fallback leakage.

### Test & Verification
- **Unit Test Suite (`tests/unit/i18n.test.js` & `tests/unit/router.test.js`):** Expanded Vitest unit tests to assert presence and accurate bilingual translation of new license keys in both ID and EN, and added structural assertions for `#about-licenses-container` DOM elements and M3 CSS badge classes. 83/83 unit tests passing (100%).
- **Production Compilation (`npm run build`):** Clean Vite production build with 25 modules transformed, 0 bundle warnings, and 0 errors.

## [tasbihku-v1.12.5] - 2026-10-01

- **Highlight:** Resolved client-side PWA stale service worker cache artifact where historical cached HTML shells continued to render `#quote-card` with fallback translation keys (`quote_default`, `quote_source`). Implemented defensive startup DOM purging in `src/main.js` and bumped cache name to `tasbihku-v1.12.5`.

### Specific UI & Component Changes
- **Defensive Startup DOM Excision (`src/main.js`):** Added synchronous DOM query and removal targeting `#quote-card` and `.quote-toggle-wrapper` directly on `DOMContentLoaded` prior to `applyTranslations()` execution. Ensures that even when a mobile/desktop browser or installed PWA serves a stale cached HTML shell from prior offline storage, the quote card is completely stripped from the visual DOM before any text interpolation occurs.

### Core Logic & Audio/Haptic Workflows
- **PWA Cache Invalidation (`public/sw.js`):** Incremented cache name to `tasbihku-v1.12.5` to trigger browser Service Worker `updatefound` lifecycle events, purge legacy caches (`caches.delete(cacheName)`), and claim active clients immediately (`self.clients.claim()`).

### Dzikir & Habits Engine
- Preserved all habit tracking, azkar sequences, and timer/stopwatch state invariants with zero regressions.

### Test & Verification
- **Unit Test Suite (`tests/unit/router.test.js`):** Added regression assertion validating defensive DOM cleanup existence in `src/main.js`. 81/81 unit tests passing (100%).
- **Production Compilation (`npm run build`):** Clean Vite production build with 25 modules transformed and 0 errors.

## [tasbihku-v1.12.4] - 2026-10-01

- **Highlight:** Completely excised the `#quote-card` component and all associated architecture from the dashboard across frontend and data layers. Streamlines viewport ergonomics and removes visual distraction beneath `.fab-action-dock`, while purging orphaned SVG symbols, M3 state layer styling, router methods, reactive store state, persistence hydration fallbacks, and localization keys.

### Specific UI & Component Changes
- **Excised Quote Card Container (`index.html`):** Removed `#quote-card`, `#quote-content`, `#quote-collapsed-msg`, and inline `toggleQuote()` trigger from `#tasbih-dashboard-view`, letting the central counting area expand and vertically center the primary display without bottom obstruction.
- **Excised Orphaned SVG Sprite (`index.html`):** Purged `<g id="icon-9">` (sparkle icon) from SVG definition pool, which was exclusively utilized for the collapsed quote state.
- **Excised Card & State Layer CSS (`style.css`):** Removed `.quote-toggle-wrapper`, `.quote-card-m3`, `.quote-box`, and `.quote-toggle-wrapper.collapsed` class definitions (~50 lines).
- **Pruned M3 State Layer Selectors (`style.css`):** Excised `.quote-toggle-wrapper` selectors from standard state layer (`::before`), hover (`:hover::before`), active (`:active::before`), and active scale transform (`:active`) rules without breaking trailing commas.

### Core Logic & Audio/Haptic Workflows
- **Purged Router Methods (`src/ui/router.js`):** Removed `toggleQuote()` and `applyQuoteState()` exports and excised `window.toggleQuote` global binding.
- **Cleaned Main Entry Point (`src/main.js`):** Excised `toggleQuote` and `applyQuoteState` imports, purged `window.toggleQuote` assignment, and removed `applyQuoteState()` from the `initApp()` application boot sequence.
- **Active State Hydration Purge (`src/core/store.js`):** Excised `quoteCollapsed: false` from `DEFAULT_STATE`. Replaced legacy fallback assignment with an explicit active deletion guard (`if (typeof rawState.quoteCollapsed !== 'undefined') delete rawState.quoteCollapsed;`), ensuring stored IndexedDB and localStorage states from prior sessions are automatically sanitized on load.

### Dzikir & Habits Engine
- **Purged Localization Keys (`src/core/i18n.js`):** Removed `quote_default`, `quote_source`, and `pearl_of_wisdom` from both Indonesian (`id`) and English (`en`) dictionaries.
- **PWA Service Worker Update (`public/sw.js`):** Automated cache name bump to `tasbihku-v1.12.4` ensuring clean offline cache invalidation and client claiming.

### Test & Verification
- **Unit Test Suite (`tests/unit/router.test.js`):** Added 5 dedicated regression assertions verifying negative presence of `#quote-card`, `#icon-9`, `.quote-toggle-wrapper`, `toggleQuote`, `applyQuoteState`, `state.quoteCollapsed`, and localization keys. 80/80 tests passing (100%).
- **Production Compilation (`npm run build`):** Clean Vite build with 25 modules transformed, 0 errors, achieving net asset reductions across HTML (-0.29 kB gzip), CSS (-0.20 kB gzip), and JS (-0.22 kB gzip).

## [tasbihku-v1.12.3] - 2026-09-30

- **Highlight:** Resolved the dashboard reset capability defect by introducing an ergonomic, mode-aware Material 3 Tonal Reset Button (`#dashboard-reset-btn`) within a symmetrical `.fab-action-dock` flanking the primary Large FAB. Restores full, intuitive stop/reset operational control to Counting, Stopwatch, and Timer modes with safety modal confirmations for tasbih counting, instant haptic resets for paused timekeeping, dynamic state synchronization, and a global desktop keyboard shortcut (`KeyR`).

### Specific UI & Component Changes
- **Symmetric Controls Deck (`index.html`, `style.css`):** Replaced standalone `.fab-container` with `.fab-action-dock` (`max-width: 320px`, centered flex layout with 16px gap), flanking the 152px Large FAB (`#dashboard-main-btn`) with a 48dp secondary M3 Tonal Reset Button (`#dashboard-reset-btn`) on the left and an invisible 48dp optical balance anchor (`.fab-dock-balance-anchor`) on the right, ensuring the primary TAP button remains mathematically and optically 100% centered across all mobile viewport widths (down to 320px).
- **M3 Tonal Button Tokens (`style.css`):** Styled `.btn-reset-tonal` with 48dp circular geometry (`border-radius: var(--shape-corner-full)`), `--md-sys-color-secondary-container` background, `--md-sys-color-on-secondary-container` icon fill, 1px outline-variant border, Level 1 elevation shadow, and spring active press scaling (`transform: scale(0.92)`).
- **Declarative Disabled States (`style.css`):** Declared `.btn-reset-tonal.is-disabled` and `:disabled` rules (`opacity: 0.35`, `pointer-events: none`, grayscale filter, muted border), preventing layout shifts during zero/idle states.

### Core Logic & Audio/Haptic Workflows
- **Restored Free Counter Reset (`src/modules/tasbih.js`):** Implemented and exported `resetFree()` with `modal_reset_free_title` confirmation dialog, safe count zeroing, reactive UI synchronization, and 25ms tactile haptic feedback (`vibrate(25)`).
- **Stopwatch & Timer Reset Enhancements (`src/modules/tasbih.js`):** Connected `resetStopwatch()` and `resetTimer()` to the unified reset trigger with 20ms tactile haptic feedback (`vibrate(20)`), interval termination, elapsed/target duration clearing, setup area restoration, and immediate disabled state updating.
- **Unified Action Dispatcher & Keyboard Harness (`src/main.js`):** Implemented `handleDashboardReset()`, bound global window APIs (`window.handleDashboardReset`, `window.resetFree`, `window.resetStopwatch`, `window.resetTimer`), and wired desktop `KeyR` keyboard event listener with `.modal.active` and input-focus guards to suppress background triggers during open dialogs.
- **Dynamic Mode Reactivity (`src/ui/router.js`):** Implemented `updateResetButtonState()`, synchronizing disabled states and contextual WAI-ARIA labels (`aria-label` / `title`) across Counting (`freeCount > 0`), Stopwatch (`elapsedTime > 0` or `running`), and Timer (`targetDuration !== null` or `remainingTime !== null` or `running`). Hooked into `switchDashboardMode()`, `updateStopwatchUI()`, `updateTimerUI()`, and reactive store subscriptions (`subscribe('freeCount')`).

### Dzikir & Habits Engine
- **Protection Against Accidental Reset:** Retained dual-layer protection for dhikr recitations where resetting count requires intentional confirmation via `modal_reset_free_title`, preventing accidental destruction of dhikr counts during high-cadence tapping.
- **Bilingual i18n Verification:** Re-verified complete Indonesian and English localization strings (`modal_reset_free_title`, `modal_reset_stopwatch_title`, `modal_reset_timer_title`, `btn_reset`).

### Test & Verification
- **Automated Unit Tests (`npm test`):** 75/75 unit tests passing (100% pass rate) across 4 test suites (`tests/unit/router.test.js`, `tests/unit/habits.test.js`, `tests/unit/dzikir.test.js`, `tests/unit/i18n.test.js`), including 6 new tests asserting reset button DOM structure, M3 styling rules, state synchronization, and keyboard handling.
- **Production Compilation (`npm run build`):** Clean Vite bundle compilation in 345ms with 0 errors or warnings (25 modules transformed).

## [tasbihku-v1.12.2] - 2026-09-30

- **Highlight:** Transform `page-player` from a monolithic scroll container into an ergonomic Three-Tier Docked Viewport Architecture. Fixes the long-dhikr recitation paradox by isolating reading recitations into an independently scrollable sanctuary (`#player-scroll-viewport`) and pinning repetition controls into an elevated, thumb-zone docked action console (`#player-bottom-bar`). Relocates the repetition progress track to the bottom console lip for unified visual feedback, enforces automated scroll reset upon reading advance, injects a 60ms hardware tap debounce guard, and expands automated regression test coverage.

### Specific UI & Component Changes
- **Docked Viewport Layout (`index.html`, `style.css`):** Overhauled `#page-player` from global column scrolling into a fixed-viewport container (`overflow: hidden; height: 100%; display: flex; flex-direction: column;`).
- **Independent Reading Sanctuary (`#player-scroll-viewport`):** Extracted Arabic calligraphy (`#player-arabic`), Latin transliteration (`#player-latin`), translation (`#player-translation`), and Hadith reference (`#player-reference`) into a dedicated scrollable card with `-webkit-overflow-scrolling: touch; overscroll-behavior-y: contain;` and `calc(110px + env(safe-area-inset-bottom))` bottom clearance to guarantee zero text occlusion behind docked controls.
- **Docked Repetition Action Console (`#player-bottom-bar`):** Created a fixed, elevated M3 Surface Container console (`--md-sys-color-surface-container`) with glassmorphism blur (`backdrop-filter: blur(16px)`), Level 2 elevation shadow, and safe-area padding (`padding-bottom: max(12px, env(safe-area-inset-bottom))`).
- **Unified Progress Bar Lip (`#player-progress`):** Relocated the repetition progress track directly onto the upper edge of `#player-bottom-bar`, bridging the numeric counter, target indicator, and TAP button into a unified "Repetition Cockpit" directly adjacent to the thumb.
- **Ergonomic Controls Deck (`.player-controls-deck`):** Arranged the Undo button (`#player-undo-btn`, 48px round button with M3 outline), Counter & Target badge (`#player-counter` in 1.85rem tabular numbers with `#player-target-display`), and Main Tap Button (`#player-main-btn`, wide pill squircle with 56px height, level 3 elevation, and spring press feedback) horizontally across the natural thumb arc for left- and right-handed worshippers.
- **Accessibility & Reduced Motion:** Added full reduced-motion overrides for `.player-deck-tap-btn`, `.player-deck-btn-undo`, and `.player-scroll-viewport` under `@media (prefers-reduced-motion: reduce)`.

### Core Logic & Audio/Haptic Workflows
- **Automated Scroll Reset on Page Advance (`src/modules/dzikir.js`):** In `updatePlayerUI()`, introduced automatic `scrollViewport.scrollTop = 0` whenever `state.playerIndex` changes, eliminating the scroll position bleed defect where the next reading started scrolled halfway down.
- **Hardware Tap Debounce Guard (`src/modules/dzikir.js`):** Injected a 60ms timestamp guard (`Date.now() - lastPlayerTapTime < 60`) into `incrementPlayer()`, preventing hardware double-triggering or ghost counts from rapid physical tapping or simultaneous touchstart/click event dispatching.
- **Full Gesture & Keyboard Invariance (`src/main.js`):** Preserved double-tap counting, 800ms long-press menu return, horizontal swipe-to-undo (`handleSwipeGesture`), and keyboard triggers (`Space`, `Enter`, `Ctrl+Z`) binding seamlessly to `#player-main-btn` and `#player-undo-btn`.

### Dzikir & Habits Engine
- **Preserved Authentic Narrations:** 100% data integrity preserved across `dzikirPagi`, `dzikirPetang`, `wiridReadings`, and custom user azkar sets.
- **Silent Micro-Habit Tracking:** Maintained `checkAndTriggerLinkedHabit()` micro-habit completion triggers upon reaching target counts without distracting toasts.

### Test & Verification
- **Automated Regression Suite (`tests/unit/router.test.js`):** Expanded Vitest unit tests with 5 comprehensive assertions verifying presence of `#player-scroll-viewport` and `#player-bottom-bar`, correct element nesting, CSS layout rules, and presence of tap debounce & scroll reset guards.
- **Vitest Run (`npm test`):** 69/69 unit tests passing (100%) across 4 test suites with 0 regressions.
- **Production Compilation (`npm run build`):** Clean Vite bundle compilation with 25 modules transformed in 350ms, generating optimized gzip-compressed distribution assets.

## [tasbihku-v1.12.1] - 2026-09-30

- **Highlight:** Complete excision of "Privacy Mode" (Stealth Mode) and "Full Screen" buttons from `page-player`. Achieves bilateral 1:1 visual symmetry in the player top-bar, eliminates accidental recitation dimming and inconsistent web fullscreen prompts in favor of native PWA standalone display mode, purges dead SVG sprites, CSSOM rules, and global JavaScript window bindings, and expands automated regression test coverage.

### Specific UI & Component Changes
- **Player Top-Bar Excision (`index.html`):** Excised `<button onclick="toggleStealthMode()">` and `<button onclick="toggleFullscreen()">` from `#page-player .top-bar`, leaving only the navigation back button and restart button.
- **Top-Bar Bilateral 1:1 Symmetry:** Restored true geometric centering to `#player-title` (`flex-grow: 1; text-align: center;`). Previously, the 40px left button vs 120px right button cluster skewed the title leftward; the layout now has symmetrical 40px icon buttons flanking the title.
- **SVG Sprite Sheet Pruning (`index.html`):** Removed unused SVG symbol definitions `<g id="icon-16">` (privacy eye-slash) and `<g id="icon-17">` (expand corners), reducing initial critical path HTML payload.
- **CSSOM Streamlining (`style.css`):** Removed 14 lines of obsolete `.stealth-mode` styles (`.stealth-mode #player-text-container`, `.stealth-mode #player-counter`, `.stealth-mode #player-target-display`, `.stealth-mode #player-reading-info`, `.stealth-mode #player-reference`, `.stealth-mode .progress-fill`), saving ~0.24 kB in stylesheet size.

### Core Logic & Audio/Haptic Workflows
- **Global Scope De-Pollution (`src/main.js`):** Excised `window.toggleFullscreen` and `window.toggleStealthMode` function bindings. Eliminates inconsistent browser fullscreen permission popups and iOS Safari failure cases.
- **Defensive Startup DOM Cleanup (`src/main.js`):** Added `document.body.classList.remove('stealth-mode')` check during `DOMContentLoaded` initialization to sanitize any lingering body class on warm PWA reloads or cached DOM states.
- **Native PWA Standalone Invariance:** Relies cleanly on Web App Manifest `display: standalone` (`public/manifest.json`) for seamless, OS-level edge-to-edge recitation immersion without manual UI toggles.

### Dzikir & Habits Engine
- **Localization Dictionary Cleanup (`src/core/i18n.js`):** Removed unused ARIA translation keys `stealth_mode_aria` and `fullscreen_aria` across both Indonesian (`id`) and English (`en`) translation maps.
- **Recitation State Integrity:** Maintained 100% functionality of core recitation engine, auto-advance mechanics, undo history, calm celebration micro-animations, and habit tracking hooks.

### Test & Verification
- **Automated Regression Suite (`tests/unit/router.test.js`):** Added 4 unit test assertions validating:
  1. `global.window.toggleFullscreen` and `global.window.toggleStealthMode` are undefined.
  2. Deprecated i18n keys return fallback raw string without throwing.
  3. `index.html` contains 0 instances of `toggleStealthMode`, `toggleFullscreen`, `id="icon-16"`, or `id="icon-17"`.
  4. `style.css` contains 0 `.stealth-mode` selectors.
- **Vitest Verification:** 64/64 unit tests passing (100% pass rate across 4 test suites, Exit code 0).
- **Production Compilation:** Clean Vite build (`npm run build`) with 25 modules transformed and net asset reductions across HTML (-1.38 kB), CSS (-0.24 kB), and JS (-0.37 kB).

## [tasbihku-v1.12.0] - 2026-09-29

- **Highlight:** Replaced rigid dashboard mode switcher with an Apple Human Interface Guidelines-compliant fluid Tab View. Features an inset concentric translucent track ($R_{\text{outer}} = 12\text{px}$, $P = 3\text{px}$), an elevated hardware-accelerated sliding pill thumb ($R_{\text{inner}} = 9\text{px}$) driven by CSS variable `--tab-active-index`, contextual hairline separator suppression, native-grade 12ms selection click haptics, and comprehensive WAI-ARIA APG roving tabindex keyboard navigation.

### Specific UI & Component Changes
- **Apple HIG Concentric Track (`style.css`):** Replaced `.connected-button-group` with `.apple-tab-view` featuring $12\text{px}$ outer radius, $3\text{px}$ inset padding, neutral translucent track fill (`rgba(118, 118, 128, 0.22)`), $0.5\text{px}$ border, and subtle inner ambient shadow (`inset 0 0.5px 1px rgba(0, 0, 0, 0.25)`).
- **Elevated Sliding Pill Thumb (`.apple-tab-indicator` in `index.html`, `style.css`):** Hardware-accelerated sliding thumb with concentric $9\text{px}$ radius ($12\text{px} - 3\text{px}$), ambient multi-tier elevation shadow (`0 3px 8px rgba(0, 0, 0, 0.28), 0 1px 2px rgba(0, 0, 0, 0.16)`), $0.5\text{px}$ specular hairline highlight (`rgba(255, 255, 255, 0.14)`), and GPU transform translation via `--tab-active-index` using Apple spring easing (`cubic-bezier(0.25, 1, 0.5, 1)` over 260ms).
- **Contextual Hairline Separators (`style.css`):** $1\text{px} \times 16\text{px}$ vertical hairline dividers between unselected peer segments (`rgba(255, 255, 255, 0.16)`) dynamically suppressed adjacent to the active selection via declarative CSS `:nth-of-type()` selectors.
- **SF Pro Typographic Polish (`style.css`):** Set inactive tabs to `rgba(255, 255, 255, 0.72)` (5.1:1 WCAG AA contrast ratio) with $16\text{px}$ icon and active tabs to `#ffffff` with weight 600. Added $0.97$ active scale spring press feedback and accessible 2px primary focus ring.
- **Vestibular Motion Accessibility (`style.css`):** Enforced `@media (prefers-reduced-motion: reduce)` override disabling transform transition on the sliding thumb for instantaneous switching.

### Core Logic & Audio/Haptic Workflows
- **Router State & Thumb Coordination (`src/ui/router.js`):** Updated `switchDashboardMode()` to calculate 0-based mode index, apply `--tab-active-index` and `data-active-index` on `#dashboard-mode-switcher`, toggle `aria-selected="true|false"` and roving `tabindex="0|-1"` across all `.segment-btn` elements, and persist state.
- **Native Selection Micro-Haptics (`src/ui/router.js`):** Integrated 12ms selection tick haptic (`vibrate(12)`) on tab switches matching native iOS `UISelectionFeedbackGenerator.selectionChanged()` behavior.
- **Roving Keyboard Navigation (`src/main.js`):** Implemented `handleTablistKeyboard()` scoped to `[role="tablist"] [role="tab"]`. Supports continuous wrap-around navigation via `ArrowLeft` / `ArrowRight` as well as direct boundary navigation via `Home` (Counting) and `End` (Timer).

### Dzikir & Habits Engine
- **Display Pane Semantics (`index.html`):** Attached `role="tabpanel"` and corresponding `aria-labelledby="tab-[mode]"` to `#counting-display-area`, `#stopwatch-display-area`, and `#timer-display-area`.
- **Backward Compatibility:** Preserved all existing CSS class hooks (`.segmented-fab-container`, `.segment-btn`), attributes (`data-mode`), and IDs (`#dashboard-mode-switcher`) ensuring zero regression across habits, timers, or counting workflows.

### Test & Verification
- **Unit Test Suite Expansion (`tests/unit/router.test.js`):** Added 5 unit tests validating mode index calculation, CSS custom property updates, ARIA attributes synchronization, display area toggling, and Arrow/Home/End keyboard navigation.
- **Vitest Run (`npm test`):** 60/60 tests passing across 4 test files (100% pass rate).
- **Vite Build (`npm run build`):** Clean compilation with 25 modules transformed, 0 errors, gzip 15.82 kB HTML / 80.82 kB CSS / 48.76 kB JS.

## [tasbihku-v1.11.2] - 2026-09-29

- **Highlight:** Resolved visibility defect on habit card direct dzikir launcher button (`.habit-launch-dzikir-btn`) by implementing canonical Google Material 3 filled tonal button tokens (`.btn-tonal`) in `style.css`. Corrected dark-on-dark contrast failure, established high-contrast secondary container colors, added pill geometry with micro-elevation, and purged redundant inline JS styles in `src/modules/habits-ui.js`.

### Specific UI & Component Changes
- **Material 3 Filled Tonal Button Token Class (`style.css`):** Introduced `.btn-tonal` styled with M3 secondary container background (`var(--md-sys-color-secondary-container: #334b40)`) and on-secondary-container text (`var(--md-sys-color-on-secondary-container: #cce8da)`). Includes standard M3 state layer transitions (`color-mix` hover lighten) and active spring press physics (`scale(0.95)`).
- **Habit Launcher Action Pill (`style.css`, `src/modules/habits-ui.js`):** Styled `.habit-launch-dzikir-btn` with pill geometry (`border-radius: var(--shape-corner-full)`), 6px 14px padding, 0.75rem bold typography, Level 1 tonal elevation, and a crisp 1px outline-variant border (`var(--md-sys-color-outline-variant)`). Added subtle hover elevation (`translateY(-1px)`) and active scale feedback (`scale(0.96)`).
- **Clean Separation of Concerns (`src/modules/habits-ui.js`):** Purged fragmented inline CSS properties (`padding`, `fontSize`, `marginTop`, `borderRadius`, `display`, `alignItems`, `gap`, `width`) from `launchBtn` instantiation, delegating layout and visual presentation cleanly to `style.css`.

### Core Logic & Audio/Haptic Workflows
- **Non-Destructive Touch Target:** Ensured minimum 32dp vertical touch target and explicit `launchBtn.type = 'button'` to prevent unintentional form submissions or bubbling inside habit card containers.
- **Dzikir Launch Navigation:** Retained seamless event delegation and `e.stopPropagation()` in `launchLinkedDzikir(habit.linkedDzikirId)` when transitioning from the habit dashboard to the guided dzikir reader.

### Dzikir & Habits Engine
- **Habit Card Quick Launcher Integrity:** Preserved dynamic localization key binding `t('btn_launch_dzikir') || 'Mulai Dzikir'` with rosary emoji indicator (`📿`).
- **Store Schema Compatibility:** Zero modifications to existing habit state structures, streak calculations, or completion records.

### Test & Verification
- **Unit Test Suite (`npm test`):** 55 passed across 3 test files (100% pass rate).
- **Production Compilation (`npm run build`):** Clean Vite bundle compilation with 25 modules transformed, 0 errors, gzip 15.71 kB HTML / 80.57 kB CSS / 48.47 kB JS.

## [tasbihku-v1.11.1] - 2026-09-29

- **Highlight:** De-escalate dhikr completion animations in `page-player` from aggressive full-screen viewport ripples and heavy haptics into calm, non-expressive micro-interactions. Scoped visual feedback exclusively to the progress indicator, softened haptic confirmation, dampened counter scale expansion, added smooth card cross-fades, silenced mid-reading toasts, and enforced reduced-motion accessibility overrides.

### Specific UI & Component Changes
- **Abolished Viewport Scale Ripple (`style.css`):** Completely removed `@keyframes heartbeat-ripple` and `.celebrate-heartbeat` which previously scaled the root `#page-player` viewport container to `1.05` and spiked brightness to `1.2`. Eliminated violent screen shaking during sacred Arabic recitation.
- **Scoped Progress Luminance Glow (`style.css`, `src/ui/router.js`):** Implemented `.progress-complete-glow` with `@keyframes progress-complete-glow` (`filter: brightness(1.25) drop-shadow(0 0 8px var(--md-sys-color-primary))`, 350ms duration). Refactored `triggerCelebration()` in `src/ui/router.js` to target `#player-progress` exclusively with zero root container deformation.
- **Counter Micro-Scale Dampening (`style.css`):** Reduced `@keyframes m3-counter-pop` and `@keyframes expressivePop` maximum scale surge from an aggressive `1.18` (18% jump) down to a subtle, calm `1.05` (5%) micro-pulse with standard easing, eliminating visual jitter during rapid counting.
- **Card Transition Dissolve (`style.css`, `src/modules/dzikir.js`):** Added `transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1)` to `#player-text-container`. Softened page-advance in `goToNextPlayerPage()` with a 150ms opacity dissolve, eliminating jarring text cuts when advancing between adhkar.
- **Accessibility & Reduced Motion (`style.css`):** Declared an explicit `@media (prefers-reduced-motion: reduce)` block neutralizing all transforms, animations, and opacity transitions across counter, progress, timer, and text containers in full compliance with WCAG 2.2 Criterion 2.3.3.

### Core Logic & Audio/Haptic Workflows
- **Calm Haptic Confirmation (`src/modules/dzikir.js`):** Replaced the aggressive 5-burst `[50, 100, 50, 100, 100]` (400ms) completion buzzer with an understated, gentle dual-tap `vibrate([35, 45, 35])` (115ms total), mimicking traditional physical wooden tasbih beads.
- **Mid-Session Habit Toast Suppression (`src/modules/dzikir.js`):** Silenced intrusive `showStackingCelebrationToast()` floating card popups during individual page completions inside `page-player`. Habit tracking state (`checkAndTriggerLinkedHabit`) remains fully updated in the store while preserving uninterrupted recitation focus.

### Dzikir & Habits Engine
- **Macro-Completion Integrity:** Preserved single consolidated completion celebration modal and macro-habit tracking upon completing the entire guided session (pagi, petang, wirid) or custom list.
- **Router API Stability:** Retained backward-compatible `triggerCelebration()` signature with graceful DOM fallbacks.

### Test & Verification
- **Unit Test Suite (`npm test`):** 55 passed across 3 test files (100% pass rate).
- **Production Compilation (`npm run build`):** Clean Vite bundle compilation with 25 modules transformed, zero syntax errors, and optimized CSS/JS assets.

## [tasbihku-v1.11.0] - 2026-09-29

- **Highlight:** Comprehensive Google Material 3 (M3) Design system alignment across the TasbihKu dashboard (`#page-dashboard`), featuring canonical elevation tokens, an M3 Connected Button Group for view switching, a centered M3 Assist Chip for streak tracking, an authentic M3 Large FAB primary touch action, and an Outlined Tonal Card for wisdom quotes.

### Specific UI & Component Changes
- **Material 3 Token Matrix (`style.css`):** Declared official Google Material 3 elevation levels (`--md-sys-elevation-level-0` through `--md-sys-elevation-level-5`), expanded surface container hierarchy (`surface-container-lowest`, `surface-container-highest`, `surface-dim`, `surface-bright`), and added M3 state-layer opacity tokens (`hover 0.08`, `focus 0.10`, `pressed 0.12`).
- **Top App Bar Standardization (`style.css`, `index.html`):** Standardized top bar height to 64dp with 40dp visual icon button containers and 48dp minimum touch bounds. Aligned `#app-mode-switcher` and menu icon button with M3 state layers.
- **Streak Assist Chip (`index.html`, `style.css`):** Resolved flex cross-axis stretch bug that expanded the streak badge across 100% of the screen. Converted `#streak-badge` into a centered 32dp M3 Assist Chip (`.streak-chip`) with warm M3 Tertiary Container background (`#564519`), M3 outline border (`rgba(220, 196, 140, 0.25)`), Level 1 elevation, and excised skeuomorphic neon orange glow.
- **M3 Connected Button Group (`index.html`, `style.css`):** Replaced 3 bulky separated vertical tiles (76px tall) with canonical M3 Connected Button Group (`.connected-button-group`) featuring a unified 40dp height container, continuous 1px outline-variant border, outer pill corners (`border-radius: 9999px`), horizontal inline icon and label, and active selection fill (`var(--md-sys-color-secondary-container)`).
- **M3 Large Hero FAB (`style.css`, `index.html`):** Modernized the 152px TAP button (`.fab-large`, `.m3-fab-large`) to M3 Large FAB specifications with 36px squircle radius (`--shape-corner-xl`), Level 3 tonal elevation, authentic spring press feedback (`scale(0.95)`), removal of skeuomorphic inset specular highlights, and excision of the obsolete background radar pulse DOM (`#dashboard-fab-ripple`).
- **Mutiara Hikmah Outlined Tonal Card (`style.css`):** Standardized quote container (`#quote-card`, `.quote-card-m3`) into an M3 Outlined Tonal Card, replacing the dashed outline with a crisp 1px solid `var(--md-sys-color-outline-variant)` border and pill corner radius (`--shape-corner-full`) in collapsed state.

### Core Logic & Audio/Haptic Workflows
- **Decoupled Dynamic JavaScript Gradients (`src/modules/tasbih.js`, `src/ui/router.js`):** Eliminated all hardcoded `linear-gradient(...)` string injections from `updateStopwatchUI()`, `updateTimerUI()`, and `switchDashboardMode()`. Integrated semantic M3 CSS color tokens (`var(--md-sys-color-primary)`, `var(--md-sys-color-error)`) and `.is-paused` class toggles.
- **Tactile State Synchronization:** Maintained the proven 60ms physical tap debounce guard in `incrementFree()` alongside M3 spring micro-press animations.

### Dzikir & Habits Engine
- **Streak Calculation Invariance:** Preserved full compatibility with `calculateStreak()` and `updateStreakBadge()` in `src/modules/habits-ui.js`, seamlessly reflecting user istiqamah days on the newly centered M3 Assist Chip.
- **View Switching Parity:** Seamless integration between `switchDashboardMode()` and the new Connected Button Group with zero regression across Counting, Stopwatch, and Timer modes.

### Test & Verification
- **Automated Unit Tests (`npm test`):** 55 passed across 3 test suites (`tests/unit/i18n.test.js`, `tests/unit/dzikir.test.js`, `tests/unit/habits.test.js`) with 100% pass rate.
- **Production Compilation (`npm run build`):** Clean Vite bundle compilation in 1.31s with zero errors or warnings (25 modules transformed).

## [tasbihku-v1.10.0] - 2026-09-29

- **Highlight:** Streamlined dashboard counter architecture into an intentional, distraction-free minimalist interface by removing the `.gap-2` action container (`-1`, `Reset`, and `Mode Zen` buttons) and completing a synchronized 7-layer cleanup across markup, core modules, keyboard listeners, touch swipe gestures, stylesheet definitions, and test suites.

### Specific UI & Component Changes
- **Dashboard Action Container Excise (`index.html`):** Removed the `.gap-2` flex button row directly below `#dashboard-main-btn` (TAP) containing `#dashboard-decrement-btn` (`-1`), `#dashboard-reset-btn` (`Reset`), and `#btn-open-zen` (`Mode Zen`).
- **Zen Mode Full-Screen Overlay Removal (`index.html`):** Excised the entire `#zen-counter-overlay` DOM tree including `#zen-top-bar`, `#zen-counter-display`, `#zen-target-display`, and secondary decrement button `.zen-action-btn`.
- **CSS Architecture Streamlining (`style.css`):** Removed 105 lines of pitch-black OLED Zen mode rules (`.zen-overlay`, `.zen-overlay.active`, `.zen-top-bar`, `.zen-title`, `.zen-target`, `.zen-close-btn`, `.zen-center-area`, `.zen-counter-number`, `.zen-hint`, `.zen-bottom-bar`, `.zen-action-btn`), reducing uncompressed stylesheet footprint by ~2.8 KB and optimizing CSSOM parse time.
- **Layout Spacing Stability:** The remaining space below `.fab-container` is seamlessly absorbed by `#quote-card` (`mt-auto`), perfectly centering the primary 160px TAP target with clean vertical rhythm.

### Core Logic & Audio/Haptic Workflows
- **Module Simplification (`src/modules/tasbih.js`):** Removed `decrementFree()`, `toggleZenMode()`, `confirmResetFree()`, and `undoFreeReset()`. Excised dead `#zen-counter-display` DOM queries from `incrementFree()`, eliminating redundant microtasks during high-speed tapping.
- **Global & Event Harness Cleanup (`src/main.js`):** Removed `handleDashboardReset()`, obsolete module imports, and `window.*` global assignments (`window.handleDashboardReset`, `window.decrementFree`, `window.toggleZenMode`).
- **Keyboard Shortcuts Polish (`src/main.js`):** Excised Zen overlay checks from Space/Enter, removed Escape listener for Zen dismissal, removed Minus/ArrowDown decrement triggers, and preserved Ctrl+Z undo exclusively for Guided Player mode.
- **Touch Gesture Integrity (`src/main.js`):** Updated `handleSwipeGesture()` to remove obsolete `undoFreeReset()` on dashboard counting mode, eliminating potential `ReferenceError` crashes on horizontal swipe.
- **Reactive Subscriptions (`src/main.js`):** Cleaned up `subscribe('freeCount')` to solely synchronize `#free-counter`.

### Dzikir & Habits Engine
- **Intentional Counter Adjustment:** Users retain full control over their count via `promptManualCount()` by tapping the large count display (`#free-counter`) to enter any value or reset to 0, avoiding accidental resets during recitation. Target configuration remains active via `promptTargetLimit()`.
- **i18n Token Invariance:** Retained `btn_reset` in `src/core/i18n.js` ensuring full backward compatibility and zero test regression in `tests/unit/i18n.test.js`.

### Test & Verification
- **Unit Test Suite (`tests/unit/habits.test.js`):** Removed `decrementFree` imports and test assertions. Vitest ran 55/55 tests with 100% pass across all 3 test files.
- **Production Compilation (`npm run build`):** Vite production build compiled clean in 361ms with 0 errors, reducing bundle size across all assets (HTML gzip: 15.67 kB, CSS gzip: 79.90 kB, JS gzip: 48.80 kB).

## [tasbihku-v1.9.1] - 2026-09-29

- **Highlight:** Complete canonical authentic narrations for Morning and Evening Dhikr (*Dzikir Pagi & Petang*) with full untruncated Ayat Kursi, Al-Mu'awwidhat (3 Quls: target 3x), verified Sunnah invocations, enhanced Arabic diacritic typography, and state migration.

### Specific UI & Component Changes
- **Arabic Diacritic Line-Height Polish (`style.css`):** Raised `.arabic-text` line-height from `1.6` to `1.8` across the player reading surface, ensuring double-stacked Arabic harakat, maddah, and Quranic waqf marks render cleanly on mobile viewports without glyph clipping.
- **Player Typography & Layout Invariance (`index.html`):** Ensured full 50-word Ayat Kursi scrolls smoothly within `#player-text-container` with bounded overflow while keeping counter and tap action buttons firmly anchored.

### Core Logic & Audio/Haptic Workflows
- **State Store Migration (`guidedDataVersion: 2`):** Added migration logic in `src/core/store.js` that automatically purges stale, truncated default guided caches from older versions (`rawState.guidedData.pagi` and `petang`) while strictly preserving user-created custom lists in `customList`.
- **3 Quls Sequential Counting Ergonomics:** Segmented Surah Al-Ikhlas, Al-Falaq, and An-Nas into distinct single-responsibility player pages with exact `target: 3` thresholds.

### Dzikir & Habits Engine
- **Authentic Morning Adhkar Expansion (`dzikirPagi`):** Upgraded to 16 canonical invocations: full untruncated Ayat Kursi (Al-Baqarah 255), Surah Al-Ikhlas (3x), Surah Al-Falaq (3x), Surah An-Nas (3x), *Ashbahna wa Ashbahal Mulk* (1x), *Allahumma Bika Ashbahna* (1x), *Sayyidul Istighfar* (1x), *Allahumma Inni As'alukal 'Afwa wal 'Afiyah* (1x), *Allahumma 'Afini fi Badani* (3x), *Bismillahilladzi La Yadhurru* (3x), *Radhitu Billahi Rabba* (3x), *Ya Hayyu Ya Qayyum* (1x), *Ashbahna 'ala Fithratil Islam* (1x), *Subhanallahi wa Bihamdihi 'Adada Khalqihi* (3x), *Subhanallahi wa Bihamdihi* (100x), and *Tahlil / Istighfar* (10x / 100x).
- **Authentic Evening Adhkar Expansion (`dzikirPetang`):** Upgraded to 15 canonical invocations: full untruncated Ayat Kursi (1x), Surah Al-Ikhlas (3x), Surah Al-Falaq (3x), Surah An-Nas (3x), *Amsayna wa Amsal Mulku Lillah* (1x), *Allahumma Bika Amsayna* (1x), *Sayyidul Istighfar* (1x), *Allahumma Inni As'alukal 'Afwa wal 'Afiyah* (1x), *Allahumma 'Afini fi Badani* (3x), *Bismillahilladzi La Yadhurru* (3x), *A'udzu Bikalimatillahit Tammati* (3x), *Radhitu Billahi Rabba* (3x), *Ya Hayyu Ya Qayyum* (1x), *Amsayna 'ala Fithratil Islam* (1x), and *Subhanallahi wa Bihamdihi / Astaghfirullah* (100x).
- **Bilingual Hadith Citations & Translations:** Every recitation includes verified dual-language `{ id, en }` translations and citations with hadith numbers and authentic gradings (Al-Bukhari, Muslim, Abu Dawud, At-Tirmidhi, An-Nasa'i, Ahmad, Al-Hakim, authenticated by Al-Albani).
- **Habit-Trigger Integrity:** Preserved identical first-15 character keys for shared azkar to maintain seamless backward compatibility with `checkAndTriggerLinkedHabit()`.

### Test & Verification
- **Unit Test Suite (`tests/unit/dzikir.test.js`):** Created 12 Vitest tests asserting schema structure, non-truncation of Ayat Kursi, presence of 3 Quls, valid repetition targets, and dual-language localization. Total test suite expanded to 56/56 passing tests (100% pass rate).
- **Production Compilation (`npm run build`):** Vite production bundle compiled cleanly with 0 errors across 25 modules.

## [tasbihku-v1.9.0] - 2026-09-25

- **Highlight:** Eyes-Free Zen Counter Mode, Autonomous Multi-Pitch Audio Synthesis, Direct Habit-to-Dzikir Launcher, and Istiqamah 1-Day Streak Grace Recovery.

### Specific UI & Component Changes
- **Full-Screen Zen Mode Overlay (`#zen-counter-overlay`):** Implemented an immersive, true `#000000` pitch-black OLED full-screen tap-anywhere hit surface with responsive monospace typography (`clamp(5rem, 25vw, 12rem)`), soft glowing numbers, subtle guidance hint, and long-press / escape dismiss handlers.
- **Accidental Tap Decrement (`-1`):** Added a 1-tap decrement action on both the main dashboard control bar (`#dashboard-decrement-btn`) and inside the Zen mode overlay, providing instant error correction for accidental taps without resetting counts.
- **Habit Card Quick Launcher (`.habit-launch-dzikir-btn`):** Added direct `[📿 Mulai Dzikir]` pill buttons to habit cards linked with `linkedDzikirId`, allowing users to jump directly into the relevant guided azkar (Pagi, Petang, Wirid) or custom reading.
- **Keyboard Shortcuts:** Expanded global `keydown` orchestrator with `-` and `ArrowDown` for decrements and `Escape` for closing Zen mode.

### Core Logic & Audio/Haptic Workflows
- **Autonomous Web Audio Oscillator Synthesizer:** Integrated zero-asset oscillator audio fallback (`playSynthesizedTone`) with exponential gain ramp to guarantee 100% offline audio feedback even when external sound assets fail to fetch.
- **Multi-Pitch Milestone Audio Feedback:** Synthesized distinct acoustic pitches: standard tap (520Hz sine), milestone sub-targets at 33/66/99/100 (880Hz triangle), and four-note ascending arpeggio fanfare (C5, E5, G5, C6) upon reaching target goals.
- **Calibrated Milestone Haptics:** Orchestrated tactile rhythm with standard pulse (`15ms`), sub-target cadence (`[40, 50, 40]ms`), target celebration burst (`[80, 50, 80, 50, 150]ms`), and decrement acknowledgement (`25ms`).
- **SSR / Node Document Guard:** Fortified counter logic with `typeof document !== 'undefined'` checks to ensure deterministic execution across both browser and headless test environments.

### Dzikir & Habits Engine
- **Istiqamah 1-Day Streak Grace Algorithm:** Upgraded `calculateStreak()` to support single-day skip recovery when `state.istiqamahGrace` is enabled, eliminating streak anxiety while maintaining integrity by strictly resetting on 2+ consecutive inactive days.
- **State Store Persistence & Migration:** Introduced `istiqamahGrace: true` in `DEFAULT_STATE` and `loadState()` migrations within `src/core/store.js`.
- **Localization (i18n):** Added bilingual dictionary entries in Indonesian and English for `btn_decrement`, `btn_zen_mode`, `zen_mode_title`, `zen_tap_hint`, and `btn_launch_dzikir`.

### Test & Verification
- **Unit Test Suite (`npm test`):** 44 unit tests passing cleanly across `tests/unit/i18n.test.js` and `tests/unit/habits.test.js` with 100% pass rate.
- **Production Compilation (`npm run build`):** Validated clean bundle compilation under Vite 5 and Rollup with zero asset errors across both physical canonical and Windows NTFS junction working directories (`root: fs.realpathSync(process.cwd())`).

## [tasbihku-v1.8.4] - 2026-09-08

- **Highlight:** Material 3 Expressive UI/UX Refactor — Comprehensive audit synthesis resolving accessibility focus indicators, 48px mobile touch targets, design token consolidation, and expressive spring dynamics.

### Specific UI & Component Changes
- **Accessibility & Focus Indicators:** Implemented high-contrast `:focus-visible` styling (`3px solid var(--md-sys-color-primary)` with `2px` offset) across all interactive elements (`button`, `.btn`, `.mode-btn`, `.segment-btn`, `input`, `select`, `textarea`, `a`).
- **Motion Accessibility:** Added `@media (prefers-reduced-motion: reduce)` fallbacks disabling CSS keyframe animations, setting immediate transitions (`0.01ms`), and resetting dynamic transforms across pages, modals, cards, and buttons.
- **Touch Ergonomics:** Expanded calendar month navigation buttons (`navigateCalendarMonth`) from `32x32px` to a touch-safe `48x48px` bounding area (`.calendar-nav-btn`) with flex centering, and enlarged habit detail action buttons to `48x48px`.
- **Token Consolidation & OLED Contrast:** Replaced hardcoded inline `background: rgba(...)` styles across modal inputs, selects, textareas, habit settings, and stats cards with semantic M3 tokens (`--md-sys-color-surface-container`, `--md-sys-color-outline-variant`, and `.m3-card-tile`), eliminating visual extinction on `#000000` OLED displays.
- **Nested Radii Coherence:** Standardized modal child containers and input fields to `--shape-corner-md` (`16px`) inside `--shape-corner-xl` (`28px`) modals to satisfy the nested radius hierarchy law.
- **Visual Coherence & Emojis:** Purged residual emojis (`☀️`, `🌙`, `📿`) from wirid titles, reminders, and routine dropdowns in `index.html` and `src/core/i18n.js` (Indonesian & English), standardizing on semantic typography and theme-aware SVG icons.
- **Safe Area Insets:** Enhanced modal dialog padding with `padding-bottom: max(24px, env(safe-area-inset-bottom))` for modern edge-to-edge mobile devices.

### Core Logic & Audio/Haptic Workflows
- **Expressive Dynamics & Spring Rebound:** Added M3 Expressive overshoot rebound (`var(--md-sys-motion-easing-spring-enter)`) to `.btn` release transitions and calibrated active press states to `scale(0.95)`.
- **Timer & Stopwatch Status Cue:** Added `.timer-running` pulse animation (`@keyframes m3-timer-pulse`) with automatic state toggling in `src/modules/tasbih.js` (`updateTimerUI` and `updateStopwatchUI`) providing subtle visual feedback during active sessions.

### Dzikir & Habits Engine
- **Localization Updates:** Normalized translation dictionary keys in `src/core/i18n.js` for wirid sessions (`dzikir_pagi_title`, `dzikir_petang_title`, `dzikir_wirid_title`, `reminder_pagi_title`, `reminder_petang_title`, `habit_sesi_*`, and `routine_*`) to cleanly decouple text from icon graphics.
- **Habit Modal Form Styling:** Standardized habit creation/edit modal inputs, anchor date pickers, interval inputs, and monthly calendar wrappers to semantic tokens and coordinated focus rings.

### Test & Verification
- **Unit Test Suite:** Verified 41/41 passing tests across `tests/unit/i18n.test.js` and `tests/unit/habits.test.js` via `npm test` (`vitest`).
- **Production Build:** Verified clean bundle generation via `npm run build` (`vite build`) with 0 errors.


## [tasbihku-v1.8.3] - 2026-09-08

- **Highlight:** Automated Versioning Engine & In-App Release Broadcast Review Gate — Upgraded version management architecture to synchronize version updates across all core targets and enforce draft review before release notifications.

### Specific UI & Component Changes
- **Directives:** In-App Broadcast Review Gate — Integrated Section 3.1 in `AGENTS.md` requiring automated generation and manual approval of release announcements before staging into `toast.js` or the About modal.
- **Directives:** Enriched pre-completion checklist requiring verification of broadcast copy, test suites, and clean production builds.

### Core Logic & Audio/Haptic Workflows
- **Automation:** Pre-flight Verification — Added atomic pre-flight checks in `scripts/bump-version.js` verifying target existence and regex patterns in `package.json`, `src/ui/router.js` (`APP_VERSION`), and `public/sw.js` (`CACHE_NAME`) before mutating disk.
- **Automation:** Dry-Run Simulation — Added `--dry-run` (`-d`) CLI flag to preview version increments, target diffs, and broadcast drafts without modifying files.

### Dzikir & Habits Engine
- **Changelog Engine:** Keep-a-Changelog Domain Scaffolding — Updated version bumper to automatically scaffold standardized sections (`UI & Components`, `Core & Audio/Haptic`, `Dzikir & Habits Engine`, `Test & Verification`).

### Test & Verification
- Unit test suite (`npm test`): 100% pass across all unit tests in `tests/unit/`.
- Production compilation (`npm run build`): verified clean bundle generation with 0 errors.


## [tasbihku-v1.8.2] - 2026-09-08

- **Automation:** Centralized Version Bumper — Implemented `scripts/bump-version.js` to automatically synchronize version changes across `package.json`, `src/ui/router.js` (`APP_VERSION`), `public/sw.js` (`CACHE_NAME`), and `CHANGELOG.md`.
- **Tooling:** NPM Workflow Integration — Added `"version:bump": "node scripts/bump-version.js"` to `package.json` supporting `patch`, `minor`, `major`, or explicit version string arguments.
- **Directives:** Agent Versioning Standard — Enriched `AGENTS.md` with mandatory version bumping rules, Keep-a-Changelog guidelines, and pre-completion checklists adapted from the PresensiKu repository standard.
- **Tech:** Verified 100% pass rate on unit test suites (`tests/unit/`) and production build compilation (`vite build`).

## 1.8.1 — tasbihku-v1.8.1

- **Fix (Player):** Hadith Citation Localization — Fixed an issue where `#player-reference` rendered `[object Object]` when citations were stored as localized `{ id, en }` objects (e.g., `HR. Al-Hakim 1/562, disahihkan oleh Al-Albani`, `HR. Muslim no. 2723`). Integrated universal `getLocalizedText(val, lang)` helper to seamlessly extract language-appropriate strings.
- **Fix (Editor):** Reference Input Binding — Resolved `[object Object]` display inside custom dzikir and guided session editor inputs by normalizing reference values to human-readable strings.
- **Fix (Library):** Preset Title Rendering & Search Stability — Resolved `[object Object]` titles in the Azkar library modal (`showLibraryModal`) and fixed a fatal `TypeError` during query filtering in `filterLibrary` by extracting localized names before comparison.
- **i18n:** Dynamic In-Session Language Updates — Extended `languageChanged` event listener in `src/main.js` to trigger `updatePlayerUI()`, allowing the active dzikir player to update translation and reference text immediately when switching between Indonesian and English.
- **Tech:** Centralized app version bump (`v1.8.1`) across `package.json`, `src/ui/router.js`, and updated service worker cache name (`tasbihku-v1.8.1`).

## 1.8.0 — tasbihku-v1.8.0

- **UX/UI:** CSS Container Queries Architecture — Refactored all application layout overlays, full-screen modals, sidebars, and habit/dzikir detail cards from legacy viewport media queries (`@media`) to modern CSS Container Queries (`@container`).
- **UX/UI:** Responsive Sub-components — Sub-components now adapt seamlessly based on their parent container's width, enabling fluid layout transitions for cards, grids, and modal elements regardless of browser window size.
- **UX/UI:** Centered Desktop Layouts — Adjusted habit-detail overlay to perfectly align center vertically in high resolution and desktop viewports, removing legacy bottom-alignment.
- **Tech:** Established robust backwards compatibility via `@supports not (container-type: inline-size)` graceful degradation fallback rules.
- **Tech:** Centralized app version bump (`v1.8.0`) and updated service worker cache registration.

## 1.7.9 — tasbihku-v1.7.9

- **i18n:** About Page Audit & Translation Integration — Full internationalization (i18n) audit of `#page-about`, tagging all hero text, badges, CTA actions, PWA/offline chips, main features list, feature cards, and footer info with `data-i18n` and `data-i18n-html`.
- **i18n:** HTML Content Translation Engine Support — Enhanced `applyTranslations()` in `src/core/i18n.js` to process `data-i18n-html` elements via `innerHTML = t(key)` to cleanly render HTML formatting (e.g. `<span>` tag styling and `&bull;` entity decoding) without escaping.
- **UX/UI:** Clean Standalone About Header — Removed top-bar back button from `#page-about` and center-aligned the page title and section header label for a balanced standalone layout.
- **Tech:** Centralized app version bump (`v1.7.9`) and updated service worker cache registration.


## 1.7.8 — tasbihku-v1.7.8

- **UX/UI:** Material 3 Expressive Multi-Perspective Audit & Refactor — Conducted rigorous UI/UX evaluation across Android Jetpack Compose M3 Expressive specs, Nielsen Usability Heuristics, and Visual Craft design tokens.
- **UX/UI:** Expressive Micro-Animations — Integrated a physics-based spring scale pop animation (`.expressive-pop`) on counter target count achievements.
- **UX/UI:** Material 3 Snackbar / Toast Notification System — Built `src/ui/toast.js` delivering lightweight, accessible toast notifications with action callbacks.
- **UX/UI:** User Freedom & Undo Recovery — Integrated action undo toasts for destructive counter resets, habit deletions, and custom azkar deletions.
- **UX/UI:** Expressive Geometry Math — Applied nested shape math (`inner = outer - padding`) across modal elements and container cards to eliminate visual bulge.
- **Tech:** Verified 100% pass rate across unit test suite (Vitest) and end-to-end browser tests (Playwright).
- **Tech:** Centralized app version bump (`v1.7.8`).


## 1.7.7 — tasbihku-v1.7.7

- **New:** Full Internationalization (i18n) Support — The entire application is now fully translatable. Users can seamlessly switch between Indonesian (id) and English (en) from the settings page.
- **New:** Custom Dzikir Translations — Users can now enter translations for custom azkar in both English and Indonesian inside the custom azkar editor. The active translation is displayed intelligently based on the app's global language setting.
- **UX/UI:** Replaced all hardcoded calendar arrays with the native `Date.prototype.toLocaleDateString()`, ensuring perfectly localized month and day labels across the habits UI.
- **Fix:** Fixed a `ReferenceError` exception in the habits calendar rendering logic that previously prevented the habit detail modal from opening on click.
- **Tech:** Centralized app version bump (`v1.7.7`) and updated service worker cache bundle registration.

## 1.7.6 — tasbihku-v1.7.6

- **UX/UI:** Conducted a design audit for Material 3 Expressive compliance.
- **UX/UI:** Replaced all preset quick-template button emojis with crisp, styleable inline SVG icons.
- **UX/UI:** Extracted inline styling attributes on preset elements to class definitions in `style.css`.
- **UX/UI:** Upgraded bottom sheet and detail modal overlays to use spring-standard and spring-enter motion easing curves with overshoot bounce.
- **Tech:** Fixed focus ring CSS syntax errors and removed a 170+ line duplicate block in `style.css` to clean up codebase footprint.
- **Tech:** Updated Playwright test selectors and verified 100% success on the full E2E and unit test suites.
- **Tech:** Centralized app version bump (`v1.7.6`).

## 1.7.5 — tasbihku-v1.7.5

- **UX/UI:** Reimplemented page transitions to use overlapping absolute layouts, enabling concurrent exit/entry animations with smooth scaling and opacity fades in strict compliance with Material 3 Expressive motion guidelines.
- **UX/UI:** Refactored all custom dialog and detail overlays (confirmation dialog, timer input, habit details, habit log, custom azkar, and library modals) to use visibility-based transitions instead of instant style display switches.
- **UX/UI:** Standardized modal zoom animations to utilize a springy overshoot ease curve on opening and a clean standard deceleration curve on close.
- **Tech:** Wrapped all global `window` and `history` assignments in checks for `typeof window !== 'undefined'` to resolve unit testing environment failures.
- **Tech:** Centralized app version bump (`v1.7.5`) and updated service worker cache bundle registration.

## 1.7.4 — tasbihku-v1.7.4

- **UX:** Fixed an issue where swiping back on mobile while viewing habit details would exit the app instead of closing the detail view. The detail view is now deeply integrated with the browser History API (`pushState`) for natural native-like back navigation.
- **UX:** Refactored the habit detail layout to behave visually as a full-screen standalone page on mobile devices (removing top border radiuses and drag handles) while preserving the original centered modal overlay appearance on desktop.
- **Tech:** Centralized app version bump (`v1.7.4`) and updated service worker cache bundle registration.

## 1.7.3 — tasbihku-v1.7.3

- **UX/UI:** Standardized select dropdown inputs to inherit the Material 3 filled text field pattern, replacing inconsistent hardcoded styles.
- **UX/UI:** Standardized spacing, border colors, and border-radius dimensions of routine sections to strictly map to M3 Design tokens.
- **UX/UI:** Connected routine section headers into the unified M3 State Layer overlay system for premium interactive hover and click feedback.
- **Tech:** Centralized app version bump (`v1.7.3`) and updated service worker cache bundle registration.

## 1.7.2 — tasbihku-v1.7.2

- **New:** Habit-Dzikir Stacking (Staking) — Added options in the habit modal to link habits to specific Azkars (library or custom) or entire guided sessions (Morning, Evening, Wirid). Hitting the target count in the player automatically completes the linked habit.
- **New:** Collapsible Routine Sections — Habits are now grouped visually by time of day (Pagi, Siang, Sore, Malam, Anytime) under collapsible, status-tracking headers. Sort order is persisted dynamically.
- **New:** High-Performance Caching — Replaced heavy real-time date traversal calculations for habit stats (streaks, strength scores) with real-time cached properties, accelerating UI rendering.
- **Fix:** Prevented viewport overflow clipping by adding scrollable bounds to the dialog boxes (`max-height: 85vh; overflow-y: auto;`), ensuring modal action buttons remain accessible on all mobile viewport heights.
- **Tech:** Centralized app version bump (`v1.7.2`) and updated service worker cache bundle registration.

## 1.7.1 — tasbihku-v1.7.1

- **Fix:** Fixed an issue where the PWA mobile back gesture resulted in an unnatural loop because internal back buttons were pushing state instead of popping it.
- **Tech:** Centralized app version bump (`v1.7.1`) and updated service worker cache bundle registration.

## 1.7.0 — tasbihku-v1.7.0

- **New:** Sub-target / Interval Haptic Vibration Alerts — Set haptic intervals (Off, 33, 99, 100) in settings to get distinct double-vibrations at milestones when counting without looking.
- **New:** Preset Library Search — Added a search bar in the pre-built Azkar Library modal to quickly filter default and custom dzikir presets in real time.
- **Tech:** Centralized app version bump (`v1.7.0`) and updated service worker cache bundle registration.

## Older Versions
Older history has been archived to [docs/archive/changelog_archive.md](docs/archive/changelog_archive.md).
