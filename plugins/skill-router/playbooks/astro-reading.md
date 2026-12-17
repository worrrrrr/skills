# Playbook: Astrology Reading (BaZi / Vedic / Western / Human Design)

**Skills:** `astro-reading` (combined), `bazi`, `vedic-astrology`, `western-astrology`, `human-design`
**Principles:** `evidence-over-assumptions`, `prove-it-works`, `distill-not-dump`

1. **Collect birth data once:** date (convert พ.ศ. to ค.ศ. by subtracting 543), time HH:MM, birthplace → lat/lon and timezone (`Asia/Bangkok` for Thailand), gender (needed for BaZi Da Yun). Ask only for what is genuinely missing; if time is unknown, run with 12:00 and state which parts are unreliable.
2. **Run the real calculators — never hand-calculate or invent positions.**
   - Quick deterministic report (no AI interpretation): `node <astro-reading-skill>/scripts/report.mjs --date YYYY-MM-DD --time HH:MM --city <name> --gender <male|female>` (see `--list-cities`).
   - Deep reading: run each system's `scripts/chart.mjs` (`bazi`, `vedic-astrology`, `western-astrology`, `human-design`) with the shared birth data, then interpret using each skill's `references/interpretation.md` and `assets/report-template.md`.
   - If a skill is not installed under `~/.agents/skills`, run its scripts from the repo path `plugins/astro/skills/<skill>/scripts/chart.mjs`.
3. **Interpret with evidence.** Cite computed positions only. State defaults and limits (Lahiri sidereal ≈ ±30″, Placidus vs whole-sign, mean vs true node, BaZi strength heuristic, HD time sensitivity). Do not mix zodiac systems (tropical vs sidereal) or houses across systems.
4. **Deliver the combined report:** one-line snapshot → 4 system sections → cross-system synthesis (comparison matrix, convergences with evidence from ≥2 systems, divergences, shared tensions, integrated guidance) → limitations and 1–2 reflection questions. Thai with English terms; reflective, not deterministic.
