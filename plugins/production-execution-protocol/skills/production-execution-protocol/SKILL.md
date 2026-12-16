---
name: production-execution-protocol
description: Plan and execute production deployments, releases, go-lives, and production migrations safely through pre-flight checks, backups, staged rollout with canary, rollback readiness, and post-deploy verification. Use when the user asks to deploy, release, ship, or promote changes to production, run a production data or config migration, or prepare and execute a production go-live protocol.
metadata:
  icon: 🚀
---
# Production Execution Protocol

Run production changes with explicit approval gates, the smallest safe blast radius, measurable verification, and a proven way back before live users are affected.

## When to Use

- Deploying, releasing, or promoting a build, service, or config to production.
- Running a production data, schema, or infrastructure change.
- Preparing a go-live checklist, runbook, or deploy plan.
- Deciding whether a rollout should continue, pause, or roll back.

## Operating Principles

- **Approval before impact.** Do not run production-mutating commands until the user explicitly approves the plan. Confirm again before any destructive or irreversible step.
- **Evidence over assumptions.** Every check is `PASS`, `FAIL`, or `UNKNOWN` with the command output or observation backing it. Never claim a step succeeded without evidence.
- **Smallest blast radius first.** Prefer canary or partial rollout over full cutover, and keep risky migrations separate from risky code changes.
- **Stop on red.** Any critical pre-flight failure or rollback trigger halts the rollout and moves to the rollback path.
- **Never expose secrets.** Reference secret names or config keys; do not echo values, tokens, or credentials.
- **No production access?** Produce the exact runbook, commands, checks, and rollback steps for the user to execute, clearly marked as not yet verified.

## Workflow

### 1. Scope and Approval Gate

Identify:
- Service/environment and exact artifact, version, commit, or image digest.
- Change summary and affected users, data, or dependencies.
- Maintenance window, rollback owner, and on-call/communication channel.
- Irreversible steps (data migrations, deletions, DNS cutovers) and their protection.

Present the plan and wait for explicit approval before executing production steps.

### 2. Pre-Flight Checks

Mark each item `PASS`, `FAIL`, or `UNKNOWN` with evidence. Any critical `FAIL` is a **NO-GO**.

- CI and required tests are green for the exact artifact being deployed.
- Diff has been reviewed; migrations are backward compatible; feature flags default to safe values.
- Target environment config, secrets, and quotas are verified (without printing secret values).
- Backup or snapshot exists and restore path is confirmed.
- Previous known-good artifact is available and the rollback command/procedure is written down.
- Monitoring dashboards, alerts, health endpoints, and error budgets are available.
- Rollback triggers, thresholds, and bake time are defined before rollout starts.
- On-call and stakeholders are notified for the change window.

### 3. Backup and Baseline

- Take or confirm the backup/snapshot and record its identifier.
- Record current production version, commit, or image digest.
- Capture baseline error rate, latency, and key throughput/metrics.
- Write the exact rollback command or procedure; do not defer this to an incident.

### 4. Staged Rollout

1. Deploy to staging or a preview environment first when available and run smoke tests.
2. Start with a canary: one instance, one region, or a small traffic percentage.
3. Observe errors, latency, saturation, and logs for the agreed bake time.
4. Expand in small increments, re-checking health gates between stages.
5. For schema changes, use expand-contract: deploy compatible schema first, then code, then cleanup later.
6. Pause and move to rollback immediately if any trigger fires.

### 5. Post-Deploy Verification

Collect concrete evidence for:
- Health/readiness endpoints and expected version reported.
- Smoke tests on critical user paths.
- Error rate and latency compared with baseline.
- Logs showing no new error signatures.
- Business or functional checks for the changed behavior.
- Feature flag state and any background jobs/queues draining normally.

### 6. Rollback Path

Trigger rollback when any agreed threshold is crossed, a critical smoke test fails, health checks fail, or data integrity is at risk.

1. Announce rollback and stop further rollout.
2. Execute the documented rollback procedure.
3. Verify the previous version is healthy with the same verification checks.
4. Preserve logs, artifacts, and timeline for follow-up analysis.
5. If rollback itself fails or data is at risk, escalate to the owner/on-call immediately.

### 7. Close-Out

Report the released version, timestamps, stage outcomes, verification evidence, rollback status, extended monitoring window, and follow-up items.

## Output Format

Use `assets/execution-report-template.md` for plans and status reports. Keep each phase scannable with its status (`GO`, `HOLD`, `NO-GO`, or `ROLLED BACK`), evidence, and next action. Summarize large logs down to the relevant lines.

## Guidelines

- Adapt every command to the project's actual tooling; prefer existing scripts and CI workflows over ad-hoc commands.
- If a check cannot be performed, mark it `UNKNOWN` and explain what is needed rather than skipping it silently.
- Keep the user in control: present the plan and ask before advancing past approval and irreversible gates.
