# skills

Personal collection of [Agent Skills](https://agentskills.io/) by [@worrrrrr](https://github.com/worrrrrr), installable with the [`skills`](https://skills.sh) CLI.

## Install

```bash
# List available skills without installing
npx skills add worrrrrr/skills --list

# Install all skills into the current project
npx skills add worrrrrr/skills --skill '*' -y

# Install globally (user-level)
npx skills add worrrrrr/skills --skill '*' -g -y

# Install one skill
npx skills add worrrrrr/skills --skill calc -y
```

Add `-a <agent>` (for example `-a opencode` or `-a claude-code`) to target a
specific agent, or `--copy` to copy files instead of symlinking.

## Skills

| Skill | Description | Requirements |
| --- | --- | --- |
| [`astro`](astro/SKILL.md) | Bazi (Four Pillars), Vedic (Jyotish), Western natal charts, and Human Design charts with structured reports. Offline GeoNames city lookup included. | Python 3.10+, `pip install -r astro/requirements.txt` (`pyswisseph`, `tzdata`) |
| [`calc`](calc/SKILL.md) | Deterministic math toolkit: arithmetic, symbolic algebra, calculus, matrices, statistics, unit/base conversion, number theory, and equation solving. | Python 3.10+; `pip install -r calc/requirements.txt` (`sympy`) for all commands except `eval` |
| [`start`](start/SKILL.md) | Research-first, local-first workflow for taking a project from Intent -> Goal -> Spec -> Plan -> Implement -> Product, including an AI agent workspace blueprint and SvelteKit + Tailwind v4 + Bun scaffolding. | None (Markdown only; reference snapshots under `start/assets/`) |
| [`wireframe`](wireframe/SKILL.md) | Low-fidelity wireframes, screen maps, data models, CRUD matrices, user flows, and UX/UI checklists for validating a product before coding. | None (Markdown/HTML assets under `wireframe/assets/`) |

Each skill lives in its own directory with a `SKILL.md` (`name` + `description`
frontmatter) and any scripts or assets it needs.

## Repository layout

```text
astro/       SKILL.md, requirements.txt, scripts/, assets/cities.jsonl.gz
calc/        SKILL.md, requirements.txt, scripts/
start/       SKILL.md, assets/ (reference snapshots)
wireframe/   SKILL.md, assets/
```

## Data & attribution

- `astro/assets/cities.jsonl.gz` is derived from [GeoNames](https://www.geonames.org/) and licensed under CC BY 4.0. See [`astro/assets/README.md`](astro/assets/README.md).

## License

[MIT](LICENSE)
