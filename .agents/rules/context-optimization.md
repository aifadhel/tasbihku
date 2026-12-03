# Context Optimization & Token Efficiency Rules

Durable project-local protocol inherited by all coding-agent sessions in TasbihKu.

---

## 1. KV-Cache Prefix Stability
- **Static-First Ordering:** Keep invariant rules (`AGENTS.md`, contracts, tool schemas) at the prompt prefix; append volatile history, file reads, diffs, and CLI outputs strictly at the tail.
- **No Dynamic Prefix Mutations:** Never inject timestamps, session IDs, or transient metrics into static docs (`AGENTS.md`, `PLATFORM.md`, `docs/ARCHITECTURE.md`, `.agents/PROJECT_MAP.md`, `.agents/rules/*.md`).
- **Reuse Loaded Context:** Never re-read unchanged files already in active context unless modified on disk or dropped by compaction.

## 2. Context-Window Lifecycle & Compaction (70–80% Trigger)
- **Trigger:** At 70–80% context utilization (or reasoning drift), finish the active atomic step, persist handoff state, and compact (`archive` `.agents/agent-progress.md` to `.agents/archive/` if `>16 KB`).
- **Anchored Iterative Handoff State:** Persist under `## STATE` in `.agents/agent-progress.md`:
  - `Intent`: Active goal, Touch List, and `Leave-Untouched` boundary.
  - `Files Read/Modified`: Exact repo paths and line anchors verified or touched.
  - `Decisions`: Key trade-offs and resolved assumptions.
  - `Verification Status`: Exact commands run and observed exit codes.
  - `Next Steps`: First uncompleted atomic step to resume post-compaction.

## 3. Observation Masking & Offloading
- **Offload Threshold:** Spill verbose CLI, build, test, or JSON outputs exceeding **2,000 tokens** or **100 lines** to `.agents/scratch/` or the active artifact `scratch/` directory.
- **Compact Pointer:** Retain only `[Obs:<id> offloaded -> <scratch_path>; exit=<code>; key: <1-line summary>]` in active context.
- **Never Mask:** Error tracebacks (`3–5` lines context), active-turn reasoning, edit diffs, or unresolved failures.

## 4. Token-Lean Execution & Output Density
- **Locate Before Read:** Use `rg -n` / `Select-String` + line count before reading; run header/AST scans for `>300L` files and read bounded ranges (`<=250L`; full reads only when `<200L` or correctness requires it).
- **Compute, Don't Read:** Query large JSON/logs (`src/data/azkar.json`, `src/features/dzikir-guided/*.data.json`, `CHANGELOG.md`) via Node/PowerShell one-liners; minify or pick fields instead of dumping raw payloads.
- **Bound & Prune Logs:** Use quiet flags (`npm run check --silent`, `npx vitest run ... --reporter=dot`, `npx vite build --logLevel warn`) and grep tracebacks (`3–5` context lines); inspect `git diff --stat` and targeted hunks over full files.
- **Batch, Edit & Answer Lean:** Batch independent reads/searches in parallel; apply targeted diffs without reprinting unchanged code; use telegraphic `key: val`/table formatting; ask at most **1** clarifying question when `>=2` material interpretations exist; use authorized sub-agents (`<=1,200c` source-tagged summaries) for wide exploration.
- **Correctness Floor:** Never save tokens by skipping required reads, blindly truncating error traces, or omitting verification runs.

## 5. Preservation Boundaries (Never Compress or Mask)
- User constraints, authorization gates (`proceed` / `yolo`), and `Leave-Untouched` scopes.
- Unresolved blockers, security findings, and failed checks.
- Exact verification commands, observed exit codes, and verified `file:line` evidence pointers.
