# Skill Map

This repository has five delivery skills plus two supporting skills, all at the repository root. Use this map whenever a prompt, playbook, or old note names a skill.

## 1. Canonical delivery suite (repository root)

| Skill | Location | Owns | Gate it enforces |
|---|---|---|---|
| `atomic-plan` | `atomic-plan/` | Planning | `PLAN.md` + `plan.json` locked by `validate-plan.mjs` before code; one outcome per task; files, testids, RED test, verify command |
| `anti-slop-ui` | `anti-slop-ui/` | UI correctness | One fact/control in one home; delete duplicates before adding; real DOM chips with remove buttons; no raw token text in a textarea; no dead controls |
| `real-wiring-tdd` | `real-wiring-tdd/` | Execution correctness | RED before GREEN; real builtin/script/MCP/image wiring; no stub success or fake progress; never delete/skip/weaken tests or files to hide a bug |
| `browser-dom-qa` | `browser-dom-qa/` | Browser proof | Real Playwright keyboard/mouse; chip DOM assertions; exactly one active row; right tabs swap live panels; screenshots + `results.json` |
| `show-me-your-work` | `show-me-your-work/` | Evidence | Fresh `.png` screenshots opened and inspected; `inspected: true` manifest; final test-summary table with command/selector, expected, actual, status, evidence |

### Supporting skills

| Skill | Location | Owns | Gate it enforces |
|---|---|---|---|
| `sharpen-and-spec` | `sharpen-and-spec/` | Specification | `SPEC.md` with single-location UI allocation, proactive UX, testid contracts, and tool execution matrix |
| `wstack-conductor` | `wstack-conductor/` | Orchestration | Playbook selection, `tasks.json` ledger, and `check-ledger.mjs` exit 0 |

### Delivery order

~~~text
sharpen-and-spec
  -> atomic-plan
  -> real-wiring-tdd
  -> anti-slop-ui
  -> browser-dom-qa
  -> show-me-your-work
~~~

`anti-slop-ui` runs alongside `real-wiring-tdd` during UI work; `browser-dom-qa` and `show-me-your-work` are the closing gates.

## 2. Legacy alias map

Old playbooks and notes may name these aliases. They are **names to resolve**, not folders to load. If a folder for an alias does not exist, load the current skill instead and continue.

| Legacy alias | Load instead | Why |
|---|---|---|
| `anti-slop-svelte-ui` | `anti-slop-ui` | The rules are framework-agnostic; Svelte is only one adapter. |
| `real-engine-tdd` | `real-wiring-tdd` | Covers RED/GREEN plus real builtin, script, MCP, and image execution. |
| `iron-gate-verifier` | `browser-dom-qa` + `show-me-your-work` | Split into DOM proof and the screenshot/evidence gate. |
| `relentless-debugger` | `atomic-plan` + `real-wiring-tdd` | Reproduce with a failing test, then fix the root cause without deleting evidence. |
| `sharpen-and-spec` | `sharpen-and-spec` (unchanged) | Still the spec gate before planning. |
| `wstack-conductor` | `wstack-conductor` (unchanged) | Still the front-door orchestrator. |

## 3. Location rules

- The five current delivery skills live at the repository root: `atomic-plan/`, `anti-slop-ui/`, `real-wiring-tdd/`, `browser-dom-qa/`, `show-me-your-work/`.
- `sharpen-and-spec/` and `wstack-conductor/` also live at the repository root.
- All command examples in the current suite are relative to the repository root, e.g. `node atomic-plan/scripts/validate-plan.mjs plan.json`.
- To use the suite outside this repository, run `install-skills.ps1` / `install-skills.sh` or copy/link the seven folders into the global skills directory (`~/.config/opencode/skills/`). The repository stays the source of truth.

## 4. Resolution rule

When an instruction says "use `anti-slop-svelte-ui`" (or another legacy alias):

1. Look up the alias in section 2.
2. Load the mapped current skill(s) from section 1.
3. Do not stop to search for a missing alias folder.
4. Mention the mapping once in the work log so the reader knows why the current skill was used.
