# Playbook: Deploy Production

**Skill:** `production-execution-protocol`
**Principles:** `evidence-over-assumptions`, `approval-before-impact`, `smallest-safe-blast-radius`, `prove-it-works`

1. **Scope the change.** Identify service, environment, artifact/version/commit, affected users/data, maintenance window, owner, and irreversible steps.
2. **Present the plan and ask for explicit approval** before any production-mutating command. Use the single approval gate from `approval-before-impact`.
3. **Run pre-flight checks** (see `production-execution-protocol` skill). Record each as `PASS`, `FAIL`, or `UNKNOWN` with evidence. Any critical `FAIL` is `NO-GO`.
4. **Backup and baseline.** Confirm backup/snapshot ID, current production version, baseline metrics, and the exact rollback command.
5. **Staged rollout.** Preview/staging when available, then canary or small slice, watch health for the bake time, expand gradually. Stop on the first rollback trigger.
6. **Verify after deploy.** Health/version, smoke tests on critical paths, error rate and latency vs baseline, logs, functional checks.
7. **Close out.** Report version, timestamps, per-stage status, evidence, rollback status, extended monitoring, and follow-ups using `assets/execution-report-template.md` from the production skill.
