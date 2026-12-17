# Playbook: General Task (auto-route fallback)

**Skills:** closest available skills (auto-discovered by description)
**Principles:** pick from the Principle Trigger Table (`prove-it-works` before claiming done, `evidence-over-assumptions` when reporting, `smallest-safe-blast-radius` for scope, `approval-before-impact` for irreversible actions)

Use this when the task does not match a dedicated row in the Routing Table. The goal is to finish the work, not just describe how.

1. **Clarify (briefly).** Restate the goal in one sentence and list the deliverable(s), constraints, and what "done" looks like. If a missing answer changes the result materially or the choice is irreversible, ask one focused question; otherwise pick the smallest reasonable assumption, state it, and continue.
2. **Discover.** Check the session's available skills and installed skill folders for a closer match. If one fits, switch to its `SKILL.md` as the playbook and say so in one line. If not, continue here.
3. **Plan.** For work with more than a few steps or multiple deliverables, write a numbered plan with acceptance criteria per part and track it with the todo tool.
4. **Execute.** Make the actual change or answer, one part at a time, using real tools. Keep the change scoped to the request; preserve unrelated work; follow the project's existing conventions.
5. **Verify.** Run the project's real checks (tests, typecheck, build, lint, scripts) or re-read the produced artifact against the acceptance criteria. Fix failures before declaring completion.
6. **Deliver.** Report outcome first, then evidence (commands + results), files changed, and limitations. Audit every checklist item; mark anything unverified as `UNKNOWN`.
