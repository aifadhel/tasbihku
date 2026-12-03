# TasbihKu Platform Contracts (Shell & Shared)

Quick reference for `src/app/` and `src/shared/` (`<= 150L`/file) so feature work does not scan shell internals.

## Shell (`src/app/`)
- `define-feature.ts`: `defineFeature(manifest)` (`id, domain, slots, cmds, enabled, boot, order, contributions, keys, preload, settings, load`).
- `command-bus.ts`: `dispatch(id, payload)`, `registerCommand(id, handler, opts?)`, `registerCommandAlias`, `undoLastCommand`, `hasCommand`, `getRegisteredCommands`, `onEvent`, `emitEvent`, `useCommandMiddleware` (`intercept`/`before`/`after`).
- `feature-registry.ts`: Auto-discovers `src/features/*/*.contract.ts` via `import.meta.glob`, `loadBootFeatures()`, `preloadFeature()`, `scheduleIdlePreloads()`, `loadFeature()` with 1x retry + `vite:preloadError` recovery.
- `ports.ts`: Capability ports (`ports.storage`, lazy `ports.media`, `ports.system`, `ports.notify`) enforced on features by `biome.json` + `scripts/check-graph.mjs`.
- `slots.tsx` & `error-boundary.tsx`: Declarative `<Slot />`, `registerSlot(name, fn, order)`, `<FeatureErrorBoundary>` isolation, `mountShellSlots()`, page hooks, modal history stack, and capabilities.
- `keyboard-shortcuts.ts`: Lazy page-scoped keyboard shortcuts (`Space`/`Enter`, `KeyR`, `Ctrl+Z`, `Escape`, tablist arrows) + `AbortController` disposal.
- `version.ts`: Single `APP_VERSION` constant synced by `scripts/bump-version.js`.

## Shared (`src/shared/`, `<= 150L`/file)
- `storage.ts` & `storage-sync.ts`: `<=1KB` `localStorage` boot prefs (`tasbihKuBootPrefs`) + IDB (`tasbihKuState`, `tasbihKuCorruptBackup`) + `BroadcastChannel('tasbihku_state_sync')`.
- `store.ts`, `store-persistence.ts`, `state.schema.ts`, `state-defaults.ts`, `store-migrate.ts`: Lazy Valibot validation, `@preact/signals-core` leaf `stateSignals`, `structuredClone` snapshots, and corrupt quarantine.
- `schema-form.tsx` & `customizer.ts`: `<SchemaForm />` + `extractSchemaFields()` + lazy theme cascade (`defaults < preset < user < URL`), `adoptedStyleSheets` `@layer overrides`, and preset JSON import/export.
- `i18n.ts` & `i18n-core.json`: `t(key, params)`, `setLanguage`, `getLanguage`, `getLocalizedText`, `registerTranslations(bundle)`, `applyTranslations()`.
- `media.ts`, `media-tones.ts`, `system.ts`, `toast.ts`, `dom-effects.ts`: Audio/haptics, SW/install/wake-lock, toasts, and celebration helpers.
