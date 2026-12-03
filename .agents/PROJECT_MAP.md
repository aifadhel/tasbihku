# TasbihKu Hierarchical Project Map (JIT Discovery Index)

Consult this map and [CODEMAP.md](../CODEMAP.md) before reading implementation files. Load only the slice needed for the active task.

## 1. Entry & Core Shell

| Path | Role | Read when: |
|---|---|---|
| [index.html](../index.html) | App shell DOM landmarks, SVG `#icon-*` defs | Adding/modifying page markup or modal landmarks |
| [style.css](../style.css) | `@layer reset, tokens, primitives, features, overrides` manifest | Checking CSS import order or cascade layers |
| [src/main.ts](../src/main.ts) | Thin shell bootstrap (`<= 120L`), `?safe=1` recovery | Changing startup sequence or boot recovery |
| [src/app/](../src/app/) | `command-bus.ts`, `feature-registry.ts`, `define-feature.ts`, `ports.ts`, `slots.tsx`, `error-boundary.tsx`, `keyboard-shortcuts.ts`, `version.ts` | Touching command routing, lazy chunks, slots, ports, or gestures |
| [src/shared/](../src/shared/) | `storage*.ts`, `store*.ts`, `state.{schema,defaults}.ts`, `schema-form.tsx`, `customizer.ts`, `i18n{.ts,-core.json}`, `media*.ts`, `system.ts`, `toast.ts`, `dom-effects.ts` (`<= 150L`/file) | Changing state schema, persistence, translations, audio/haptics, or SW registration |
| [src/styles/](../src/styles/) | `reset.css`, `tokens.css`, `primitives-{core,layout,controls,containers,dzikir-rows,overlays}.css`, `overrides.css` | Modifying M3 seed tokens, typography, or shared CSS primitives |
| [src/data/azkar.json](../src/data/azkar.json) | Built-in Azkar library entries | Updating preset Azkar items (check `Do-not-touch` gates first) |

## 2. Feature Slices (`src/features/`)

For feature domains, slots, commands, and summaries, read [CODEMAP.md](../CODEMAP.md) first, then open only `src/features/<name>/<name>.contract.ts` and the specific submodule (`<= 200L`/file).
Detailed topology and cross-feature bus contracts live in [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

## 3. Tooling, Config, Tests & Docs

| Path | Role | Read when: |
|---|---|---|
| [package.json](../package.json) | Authoritative `"version"` and npm scripts | Checking dependencies or running scripts |
| [vite.config.js](../vite.config.js) | Vite config (`realpathSync` NTFS junction fix + SW precache plugin) | Changing build output, dev port `3005`, or SW asset injection |
| [size.config.json](../size.config.json) | Gzipped budgets (`shellJsMaxGzBytes`, `shellCssMaxGzBytes`, `lazyChunkMaxGzBytes`) | Checking bundle budget thresholds |
| [scripts/check.mjs](../scripts/check.mjs) & [scripts/check-graph.mjs](../scripts/check-graph.mjs) | Structural, line-limit (`<=200/150/60L`), DAG, parity, port isolation, and `--size` verifier | Modifying architecture gates or debugging `npm run check` failures |
| [scripts/codemap.mjs](../scripts/codemap.mjs) & [scripts/new-feature.mjs](../scripts/new-feature.mjs) | Generates [CODEMAP.md](../CODEMAP.md) and scaffolds new feature slices | Updating feature contract metadata or creating a feature |
| [scripts/run-knip.mjs](../scripts/run-knip.mjs) & [scripts/bump-version.js](../scripts/bump-version.js) | Junction-safe dead-code runner and version/changelog bumper | Running `npm run deadcode` or preparing a release bump |
| [tests/unit/](../tests/unit/) & `src/features/*/*.test.ts` | Vitest architecture, i18n, schema, and feature unit tests | Adding or fixing unit/regression coverage |
| [tests/e2e/](../tests/e2e/) & [playwright.config.js](../playwright.config.js) | Playwright browser E2E suites | Auditing or updating E2E tests |
| [.github/workflows/ci.yml](../.github/workflows/ci.yml) | GitHub Actions CI (`check`, `test`, `test:e2e`, `build`, `size`) | Modifying CI pipeline checks |

## 4. `.agents/` Workspace Layout

| Path | Role | Read when: |
|---|---|---|
| [AGENTS.md](../AGENTS.md) | Standing repo rules, commands, release workflow | Every session start |
| [.agents/rules/context-optimization.md](./rules/context-optimization.md) | KV-cache, compaction, offloading, token-lean & preservation rules | Starting multi-step work or approaching compaction |
| [.agents/agent-progress.md](./agent-progress.md) | Active `## STATE` handoff ledger + recent sessions | Session open, pre-compaction, or post-compaction recovery |
| `.agents/scratch/` | Ephemeral offload files for >100L / >2k-token logs (gitignored & geminiignored) | Writing or grepping spilled build/test/JSON logs (or active artifact `scratch/`) |
| [.agents/archive/](./archive/) | Archived session logs (`agent-progress.{202610,202611,202612}.md`, geminiignored) | Auditing pre-v1.19.1 session history only |
