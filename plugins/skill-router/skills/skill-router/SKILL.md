---
name: skill-router
description: Route a task to the right skill, playbook, and principles before acting, pstack-style. Use when starting any multi-step request, when the user asks which skill/playbook/principle to use, or when a task matches core, skill-creator, workflow-distiller, or production-execution-protocol. Triggers include "ควรใช้สกิลไหน", "ใช้ playbook อะไร", "ตรวจก่อนว่าต้องใช้ skill อะไรบ้าง".
metadata:
  icon: 🧭
---
# Skill Router

Choose the right skill, playbook, and principles before doing the work, then follow them in a fixed order so behavior is consistent across tasks.

## When to Use

- At the start of a multi-step task that could involve more than one skill.
- When the user asks which skill, workflow, playbook, or principle applies.
- When a request mixes concerns, such as "deploy this" plus "record the workflow".
- When the user explicitly asks to run in router or pstack-style mode.

## Routing Loop

1. **Classify the task.** Identify the user's real goal, the surface (conversation, repo, website, production), and whether the work is reversible or production-mutating.
2. **Select the route.** Use the Routing Table below. If several rows match, pick one primary playbook and list supporting skills. If nothing matches, use the Fallback route.
3. **Announce the route briefly** before acting:

   ```text
   Skills: <skill names>
   Playbook: <playbooks/name.md>
   Principles: <principle names>
   Why: <one sentence>
   ```

4. **Load in this order.** Read the playbook file in full first, then each principle file selected, then the relevant skill `SKILL.md` if available in the installed skills or this repo. Bundled paths are relative to this skill folder.
5. **Execute the playbook.** Follow its steps and checkpoints. If a step needs a skill that is not installed, follow the closest available equivalent and say what was missing.
6. **Close the loop.** Before claiming completion, check the work against every cited principle and report concrete evidence. Cite only principles whose files you actually read this session.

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
| Anything else, or large/novel work with no matching playbook | Closest available skills | Fallback below | Pick from the Principle Trigger Table |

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

## Fallback Route

When no playbook fits:

1. Name the goal and the smallest change or answer that meets it.
2. List the skills that could help and read only the relevant ones.
3. Select at least one principle from the Trigger Table when one applies.
4. If genuinely blocked by an irreversible or ambiguous choice, ask one focused question; otherwise proceed on reversible work.

## Output Contract

- Show the route block before doing substantive work.
- In the final response, name the principles that shaped decisions and what each changed.
- Never invent evidence for a checkpoint; mark it `UNKNOWN` and state what is missing.
