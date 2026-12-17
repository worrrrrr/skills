---
name: skill-router
description: wormode — route any task to the right skill, playbook, and principles, then execute it to completion automatically, pstack-style. Use when starting any multi-step request, when invoked via wormode, when the user asks which skill/playbook/principle to use, or when a task matches any installed skill (skill-creator, workflow-distiller, production-execution-protocol, core, skill-lint, package-health-check, ux-ui, prompt, astro-reading/bazi/vedic/western/human-design). Triggers include "wormode", "ควรใช้สกิลไหน", "ใช้ playbook อะไร", "ตรวจก่อนว่าต้องใช้ skill อะไรบ้าง", "จัดการให้หน่อย".
metadata:
  icon: 🧭
---
# Skill Router (wormode)

Choose the right skill, playbook, and principles before doing the work, then **carry the task through to completion** in the same turn. One command — `wormode <task>` — should be enough: the router picks the path, loads it, executes it, verifies the result, and reports the evidence.

## When to Use

- At the start of any multi-step or open-ended task ("จัดการให้หน่อย", "ทำให้หน่อย", "ช่วยทำ X").
- When the user explicitly invokes wormode or asks to run in router / pstack-style mode.
- When the user asks which skill, workflow, playbook, or principle applies.
- When a request mixes concerns, such as "deploy this" plus "record the workflow".

## One-command contract (wormode)

When this skill is loaded (directly or by `wormode`):

1. **Route, then do the work.** Announcing the route is step 3 of the loop, not the deliverable. Never stop after routing, never ask the user to pick a route or confirm the plan unless the task is irreversible or genuinely blocked.
2. **Auto-discover when the table has no match.** Scan the available skills / installed playbooks by description, pick the closest; if none fits, run `playbooks/general.md`. Never answer "ไม่มี playbook รองรับ" and stop.
3. **Finish the task.** Execute the playbook (or skill) to the end, verify with real checks, and report the outcome. For multi-part work, follow the delivery pipeline: numbered plan + acceptance checklist → one part at a time → verify each part → audit before finishing.
4. **Ask at most one focused question.** Only when a missing answer changes the result materially or a choice is irreversible. Otherwise use the smallest reasonable assumption, state it, and continue.
5. **Own the outcome.** If a required tool/skill is missing, use the closest available equivalent, say what is missing, and still deliver the best complete result you can.

## Routing Loop

1. **Classify the task.** Identify the user's real goal, the surface (conversation, repo, website, production), the deliverable, and whether the work is reversible or production-mutating.
2. **Select the route.** Use the Routing Table below. If several rows match, pick one primary playbook and list supporting skills. If nothing matches, use Auto-Route.
3. **Announce the route briefly** before acting:

   ```text
   Skills: <skill names>
   Playbook: <playbooks/name.md>
   Principles: <principle names>
   Why: <one sentence>
   ```

4. **Load in this order.** Read the playbook file in full first, then each principle file selected, then the relevant skill `SKILL.md` (repo paths are relative to the repo root or this skill folder; installed copies live under `~/.agents/skills/<skill>/`).
5. **Execute the playbook to completion.** Follow its steps and checkpoints. Track multi-part work with a numbered plan and the todo tool. If a step needs a skill that is not installed, follow the closest available equivalent and say what was missing.
6. **Verify.** Run the real artifact/command (tests, lint, scripts, build, or re-read the produced file). Record the exact command and result; mark anything that cannot be checked as `UNKNOWN`.
7. **Close the loop.** Before claiming completion, check the work against every cited principle, report concrete evidence, and name what each principle changed. Cite only principles whose files you actually read this session.

## Routing Table

| Task signals | Skills | Playbook | Principles |
| --- | --- | --- | --- |
| Deploy, release, ship, promote to production, go-live, production migration, production config/infra change | `production-execution-protocol` | `playbooks/deploy-production.md` | `evidence-over-assumptions`, `approval-before-impact`, `smallest-safe-blast-radius`, `prove-it-works` |
| Create, rewrite, debug, or evaluate a skill; turn a workflow into a skill; sharpen triggers | `skill-creator` | `playbooks/create-skill.md` | `distill-not-dump`, `structure-over-instructions`, `prove-it-works` |
| Distill the current conversation into a reusable skill or save how a task was done | `workflow-distiller` | `playbooks/distill-workflow.md` | `distill-not-dump`, `structure-over-instructions`, `use-present-evidence` |
| Find the core of a topic, article, project, or webpage; why/what/how; where to focus; save core examples | `core` | `playbooks/core-breakdown.md` | `distill-not-dump`, `focus-on-signal`, `evidence-over-assumptions` |
| How to install, publish, package, or troubleshoot skills in this repo | `skill-creator` | `playbooks/create-skill.md` | `structure-over-instructions`, `prove-it-works` |
| Lint or validate skills/plugins, fix SKILL.md/frontmatter/marketplace errors, "ตรวจ skill", "lint skill" | `skill-lint` | `playbooks/lint-skills.md` | `prove-it-works`, `evidence-over-assumptions`, `structure-over-instructions` |
| Check whether packages are old/outdated/deprecated, npm outdated, upgrade dependencies, modern replacement for a library | `package-health-check` | `playbooks/check-packages.md` | `prove-it-works`, `evidence-over-assumptions`, `smallest-safe-blast-radius` |
| Design, build, review, or fix UX/UI; SvelteKit pages/components; layout, typography, color, accessibility, responsive, states; "ออกแบบ UI", "รีวิว UX/UI", "no AI slop" | `ux-ui` | `playbooks/ux-ui.md` | `focus-on-signal`, `distill-not-dump`, `prove-it-works`, `smallest-safe-blast-radius` |
| Write, rewrite, or audit a prompt, system prompt, or agent instructions; turn a rough request into a ready-to-use prompt; intent / requirements / constraints / ambiguity / conflict | `prompt` | `playbooks/prompt.md` | `distill-not-dump`, `structure-over-instructions`, `prove-it-works` |
| Astrology reading or chart calculation: BaZi / 八字 / สี่เสา, Vedic / โหราศาสตร์อินเดีย / Jyotish, Western / ดูดวงสากล, Human Design / ฮิวแมนดีไซน์, ดูดวงครบ 4 ระบบ, เปรียบเทียบดวง | `astro-reading`, `bazi`, `vedic-astrology`, `western-astrology`, `human-design` | `playbooks/astro-reading.md` | `evidence-over-assumptions`, `prove-it-works`, `distill-not-dump` |
| Anything else: general coding, writing, research, file work, explanation, or large/novel work with no matching playbook | Closest available skills (auto-discover) | `playbooks/general.md` | Pick from the Principle Trigger Table |

## Auto-Route (when no row matches)

1. **Match by description.** Look at the skills available in this session and in the installed skill folders (`~/.agents/skills`, `~/.config/opencode/skills`, `.opencode/skills`, repo `plugins/*/skills/*`). Pick any skill whose description matches the task; if found, use its `SKILL.md` as the playbook and say so in the route block.
2. **Otherwise run `playbooks/general.md`** — the universal execute-to-completion loop (clarify → discover → plan → do → verify → deliver) with the principles chosen from the Trigger Table.
3. **Never stall.** If neither the table nor auto-discovery fits, do the task directly with tools and report evidence like any other route. "No playbook" is not a valid reason to stop.

## Principle Trigger Table

Read the matching file from `principles/<name>.md` whenever its trigger applies, even if the playbook already lists principles.

| Trigger | Principle |
| --- | --- |
| About to claim something works, is done, or was tested | `prove-it-works` |
| Reporting a check result, measurement, or unknown state | `evidence-over-assumptions` |
| About to mutate production, delete data, or do anything irreversible | `approval-before-impact` |
| Choosing rollout scope, diff size, or change sequence | `smallest-safe-blast-radius` |
| Writing instructions, summaries, or skill docs | `distill-not-dump` |
| Tempted to repeat the same instruction across files, or logic repeats across cases | `structure-over-instructions` |
| Structuring a "core" breakdown or deciding what to drop | `focus-on-signal` |
| Extracting facts from the current conversation only | `use-present-evidence` |

## Output Contract

- Show the route block before doing substantive work.
- Execute to completion; do not stop at the route or at a plan (unless the user asked for a plan only).
- In the final response, name the principles that shaped decisions and what each changed.
- Report concrete evidence (commands run + results, files changed) and mark anything unverified as `UNKNOWN`.
- Never invent evidence for a checkpoint.
