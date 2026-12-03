# TasbihKu Architecture & Dynamic Context Map

Reference entry point for AI agents and developers. Consult `CODEMAP.md`, `PLATFORM.md`, `.agents/PROJECT_MAP.md`, and each feature's `*.contract.ts` (`// @feature ...`) for O(1) slice discovery before reading implementation files.

## 1. System Topology & Layering (Tier 1: Vite 5 + Strict TS + Preact + Signals + Valibot)

```
                 index.html  (minimal 83L shell landmarks + #app-modals-root + SVG defs)
                     │
                src/main.ts  (thin shell bootstrap + manifest boot + ?safe=1 recovery)
           ┌──────────┼──────────┐
           ▼          ▼          ▼
      src/app/   src/shared/  src/styles/ (@layer reset,tokens,primitives,overrides)
   (command-bus, (<=150L/file: (reset, OKLCH+semantic tokens, --z-* ladder, overrides)
    registry,     storage+sync,
    ports,slots,  store+persist,
    err-boundary, i18n,customizer,
    define-feat,  schema-form,
    shortcuts,    Valibot I/O)
    version)
           │
           ▼  import.meta.glob auto-discovery + boot/order + intent/idle preload
   src/features/<name>/   (depth-1 flat, <=200L/file, <=60L *.contract.ts, lazy CSS)
    ├── tasbih-counter/   Free counter, target limiter, stopwatch, timer (leaf signals)
    ├── dzikir-guided/    Wirid/Pagi/Petang JSON datasets + docked Preact player
    ├── dzikir-custom/    Custom dzikir list, editor, azkar library, Valibot share/AI
    ├── habits-core/      Pure dates, streaks, EMA strength, CSV export
    ├── habits-ui/        Routine cards, drag/drop, modals, calendar, confetti, lazy charts
    └── settings-shell/   SPA router, modal stack, lazy customizer, OLED/audio/backup
```

---

## 2. Structural Rules (Enforced by `npm run check`, `npm run typecheck`, `npm run lint`, `npm run deadcode`, `npm run size`)

1. **Strict TypeScript (`allowJs: false`):** Zero `.js` files under `src/`. Enforces `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, and Preact automatic JSX (`jsxImportSource: "preact"`).
2. **Line ceilings & DAG:** `.ts`/`.tsx`/`.css` in `src/app/` & `src/features/` `<= 200L`; `src/shared/*.{ts,tsx}` `<= 150L`; `*.contract.ts` `<= 60L` (only `import type` + `defineFeature`); `*.i18n.json` `<= 150L` (`id`/`en` parity); `PLATFORM.md <= 60L`; zero runtime import cycles (`scripts/check-graph.mjs`).
3. **Ports & Isolation:** Depth-1 flat feature folders, zero `index.{ts,tsx}` barrels, zero cross-feature non-contract imports, header-vs-manifest parity enforced. Features access `storage`/`media`/`system`/`notify` exclusively via `src/app/ports.ts` (enforced by Biome `noRestrictedImports` + `scripts/check-graph.mjs`), and register UI declaratively via `registerSlot()` + `<FeatureErrorBoundary>`.
4. **Zero globals & storage discipline:** Zero `window.<fn> = ...` assignments; zero inline `on*=`/`<style>` in `index.html`; zero raw `localStorage` outside `src/shared/storage*.ts` (`<=1 KB` `tasbihKuBootPrefs` + IDB primary `tasbihKuState` + corrupt quarantine `tasbihKuCorruptBackup` + `BroadcastChannel`).
5. **CSS Cascade Layers & Tokens:** `@layer reset, tokens, primitives, features, overrides` in `style.css`; every feature CSS wraps rules in `@layer features`, uses `var(--...)` semantic & `--z-*` tokens (`0` raw hex colors or numeric `z-index` literals, verified by `scripts/check.mjs`), and loads lazily. Neutral Apple dark gray OLED surfaces (`#161817`..`#3a3a3c`) and WCAG AA `>=4.5:1` contrast are preserved.
6. **Bundle budgets (`size.config.json`):** Shell JS `<= 15 KB` gz (`15360 B`), Shell CSS `<= 78 KB` gz (`79872 B`), lazy chunks `<= 40 KB` gz (`40960 B`). Valibot stays inside lazy chunks (`store-migrate`, `backup-routing`, `dzikir-share-codec`, `dzikir-ai-prompt`, `customizer`, `schema-form`).

---

## 3. Data Flow, Customizability & Recovery Lifecycle

1. **Declarative Slots & Error Boundaries:** `mountShellSlots()` binds shell landmarks (`app-nav`, `dashboard-tasbih`, `dashboard-habit`, `streak-badge`, `stacking-toasts`, `page-shell`, `player-view`, `editor-view`, `stats-view`, `about-view`, `settings-panel`, `modal`, `modal-top`) via `<Slot />` wrapped in `<FeatureErrorBoundary>`.
2. **Manifest-Driven Boot & Intent Preloading:** `src/app/feature-registry.ts` discovers `src/features/*/*.contract.ts`, boots `boot: true` features by `order`, schedules idle preloads, and preloads on menu hover/focus with 1x retry + `vite:preloadError` recovery.
3. **Signal-Backed Persistence & Bus Controls:** `src/shared/store.ts` backs `state` and leaf `stateSignals` with `@preact/signals-core`, `structuredClone` snapshots, lazy Valibot validation, and corrupt quarantine. `src/app/command-bus.ts` supports middleware (`intercept`, `before`, `after`), stable command aliases, and ring-capped `undo`.
4. **Schema-Driven Customizer & Safe Mode:** Per-feature Valibot `uiMeta` schemas pair with `src/shared/schema-form.tsx` (`<SchemaForm />`) and lazy `src/shared/customizer.ts` (`defaults < preset < user < URL` cascade, `adoptedStyleSheets` `@layer overrides`, preset JSON import/export). Booting with `?safe=1` bypasses all overrides and offers quarantine recovery.

---

## 4. Agent Discovery & JIT Loading Heuristics

Read `CODEMAP.md` first, scaffold new slices with `npm run new:feature -- <name> [domain]`, and open only the target feature's `*.contract.ts` and relevant submodule:

| Domain | Feature / Shell Entry | Shared Contracts / Bus | What NOT to Load |
|---|---|---|---|
| **App Bootstrap & Routing** | `src/main.ts`, `src/app/` | `command-bus.ts`, `feature-registry.ts`, `ports.ts`, `slots.tsx`, `error-boundary.tsx` | Feature internals |
| **Tasbih Counter & Timers** | `src/features/tasbih-counter/` | `habits:track-activity`, `ui:show-modal`, `tasbih-counter.schema.ts` | Dzikir, Habits |
| **Guided Dzikir & Player** | `src/features/dzikir-guided/` | `habits:track-activity`, `habits:check-linked`, `dzikir:player-back` | Habits UI, Charts |
| **Custom Dzikir & Sharing** | `src/features/dzikir-custom/` | `dzikir:start-player`, `dzikir:get-session`, `ui:show-modal` | Guided JSON datasets |
| **Habits Logic & CSV** | `src/features/habits-core/` | Capability `habitsCore`, event `habits:completed-linked` | Habits DOM, CSS |
| **Habits UI, Calendar & Charts** | `src/features/habits-ui/` | `useCapability('habitsCore')`, lazy `habits-charts-*.tsx`, `habits-ui.schema.ts` | Dzikir datasets |
| **Routing, Theme & Backup** | `src/features/settings-shell/` | `settings:*`, `ui:show-modal`, `settings-shell.schema.ts`, lazy `settings-customizer` | Business logic |
| **Persistence, i18n & Forms** | `src/shared/{storage,store,i18n,schema-form,customizer}` | `src/features/*/*.i18n.json`, `state.schema.ts` | Feature UI code |
