# skills

Agent skills for building, verifying, and shipping software without slop. All seven skills live at the repository root; there is no `.agents/` folder in this repo.

## Layout

~~~text
.
├── atomic-plan/              # plan lock + test-first task breakdown
├── anti-slop-ui/             # one fact, one home, real DOM chips
├── real-wiring-tdd/          # RED/GREEN + real tool wiring
├── browser-dom-qa/           # real Playwright DOM proof
├── show-me-your-work/        # inspected screenshots + evidence table
├── sharpen-and-spec/         # SPEC.md gate
├── wstack-conductor/         # front-door orchestrator + playbooks
├── SKILL_MAP.md              # canonical names + legacy alias map
├── install-skills.ps1        # one-command global installer (Windows)
├── install-skills.sh         # one-command global installer (Bash)
└── start/                    # starter/template skill
~~~

## Delivery chain

~~~text
sharpen-and-spec -> atomic-plan -> real-wiring-tdd -> anti-slop-ui -> browser-dom-qa -> show-me-your-work
     spec gate          plan          red/green         one fact        real browser      inspected
                        first          real wiring       one home        DOM proof         evidence
~~~

| Skill | What it enforces | Use it when |
|---|---|---|
| `atomic-plan` | Atomic tasks with exact files, `data-testid` contracts, RED-first tests, and verification commands. Plan lock before code. | Any change touching more than one file or taking longer than 15 minutes. |
| `anti-slop-ui` | One fact/control in one place, delete duplicates before adding, real DOM chips for @mentions and /commands with remove buttons, no dead controls. | Any UI build, redesign, duplicate cleanup, composer, chip, badge, tab, or sidebar work. |
| `real-wiring-tdd` | Failing test before code, real builtin/script/MCP/image wiring, no stub success or fake progress, and never delete/skip tests or files to hide bugs. | Every feature, tool integration, bug fix, or rescue. |
| `browser-dom-qa` | Real Playwright keyboard and mouse input, DOM assertions for chips, single active highlight, right-tab content swaps, screenshots and JSON results. | After UI or wiring changes, before claiming the feature works. |
| `show-me-your-work` | Fresh `.png` screenshots opened and visually inspected, a manifest validated for honesty, and a final test-summary table. | Before saying "done" on every task. |

## Supporting skills

| Skill | Location | Purpose |
|---|---|---|
| `sharpen-and-spec` | `sharpen-and-spec/` | Turn a brief or frustrated request into a zero-ambiguity `SPEC.md` before planning. |
| `wstack-conductor` | `wstack-conductor/` | Front-door orchestrator with playbooks, `tasks.json` ledger, and `check-ledger.mjs`. |

## Legacy aliases

Old playbooks may still say `anti-slop-svelte-ui`, `real-engine-tdd`, `iron-gate-verifier`, or `relentless-debugger`. These are aliases, not folders. The full resolution table is in `SKILL_MAP.md`; the short version is:

| Legacy alias | Load instead |
|---|---|
| `anti-slop-svelte-ui` | `anti-slop-ui` |
| `real-engine-tdd` | `real-wiring-tdd` |
| `iron-gate-verifier` | `browser-dom-qa` + `show-me-your-work` |
| `relentless-debugger` | `atomic-plan` + `real-wiring-tdd` |

`wstack-conductor` and both playbooks now use the current names directly. `SKILL_MAP.md` remains the source of truth for future aliases.

## Install globally

The repository is the source of truth. To make all seven skills available in every OpenCode session, copy them into the global skills directory.

One command:

PowerShell:
~~~powershell
.\install-skills.ps1
~~~

Bash:
~~~bash
./install-skills.sh
~~~

Both scripts accept a custom destination: `-Dest <path>` for PowerShell, `SKILLS_DIR=<path>` for Bash.

Manual fallback:

PowerShell:

~~~powershell
$dest = "$env:USERPROFILE\.config\opencode\skills"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
"atomic-plan","anti-slop-ui","real-wiring-tdd","browser-dom-qa","show-me-your-work","sharpen-and-spec","wstack-conductor" |
  ForEach-Object { Copy-Item -Recurse -Force ".$_" $dest }
~~~

Bash:

~~~bash
mkdir -p ~/.config/opencode/skills
for skill in atomic-plan anti-slop-ui real-wiring-tdd browser-dom-qa show-me-your-work sharpen-and-spec wstack-conductor; do
  cp -r "$skill" ~/.config/opencode/skills/
done
~~~

The repo has no `.agents/` folder. Project-scoped discovery will not see root folders automatically, so install globally (above) when you want the skills available in every session.

## Validate the suite

~~~bash
# Plan schema and RED-first ordering
node atomic-plan/scripts/validate-plan.mjs atomic-plan/assets/example-plan.json

# UI slop scan (run inside the target app)
node anti-slop-ui/scripts/audit-ui-slop.mjs src

# Wiring gate against the last commit
node real-wiring-tdd/scripts/verify-wiring.mjs --base HEAD

# Real-browser QA
node browser-dom-qa/scripts/dom-qa-run.mjs \
  --scenario qa/composer.json --out qa-artifacts/composer

# Evidence report (open each PNG before running)
node show-me-your-work/scripts/build-evidence.mjs evidence.json
~~~

## Path convention

The commands above assume the repository root. If you installed the suite globally, prefix script paths with the global skills directory:

- PowerShell: `$env:USERPROFILE\.config\opencode\skills`
- Bash: `~/.config/opencode/skills`

Each SKILL.md carries the same `SKILLS_DIR` convention.

## Notes

- Scripts use only Node built-ins except `browser-dom-qa`, which needs `playwright` and a browser binary.
- `browser-dom-qa` and `show-me-your-work` write artifacts under `qa-artifacts/` and `EVIDENCE.md` in the target project; add those paths to that project's `.gitignore` if they should stay local.
- `wstack-conductor` runs `wstack-conductor/scripts/check-ledger.mjs` from the repo root; its playbooks and the five-skill suite are siblings at root.
