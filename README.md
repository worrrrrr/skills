# skills

Agent skills ของ [worrrrrr](https://github.com/worrrrrr) จัดรูปแบบเป็น **Claude Code plugin marketplace** เพื่อให้ `npx skills` ค้นพบและติดตั้งได้ทุก agent (OpenCode, Claude Code, Codex, Cursor ฯลฯ)

## Install

ติดตั้งทุก skill แบบ global:

```bash
npx skills add worrrrrr/skills --all -g
```

เลือกเฉพาะบาง plugin/skill:

```bash
npx skills add worrrrrr/skills --skill core -g
npx skills add worrrrrr/skills --skill skill-creator -g
```

ติดตั้งลง project ปัจจุบัน (ค่าเริ่มต้น) และเลือก agent เอง:

```bash
npx skills add worrrrrr/skills --agent opencode claude-code
```

ดูรายการโดยไม่ติดตั้ง:

```bash
npx skills add worrrrrr/skills --list
```

### ใช้เป็น Claude Code plugin marketplace

```text
/plugin marketplace add worrrrrr/skills
/plugin install core@worrrrrr-skills
```

## Plugins

| Plugin | Skill | Description |
| --- | --- | --- |
| `core` | `core` | Distill any topic, project, or webpage into its core value, concept, why/what/how, and where to focus, with reusable sample storage. |
| `skill-creator` | `skill-creator` | Create, test, evaluate, and iteratively refine reusable agent skills from intent, workflows, or drafts. |
| `production-execution-protocol` | `production-execution-protocol` | Plan and execute production deployments, releases, go-lives, and migrations safely with pre-flight checks, staged rollout, rollback readiness, and post-deploy verification. |
| `workflow-distiller` | `workflow-distiller` | Distill successful workflows, user corrections, input/output shapes, and project-specific rules from the current conversation into a reusable SKILL.md draft. |
| `skill-router` | `skill-router` | pstack-style router that picks the right skill, playbook, and principles for a task before acting, with playbooks and principle files bundled. |
| `skill-lint` | `skill-lint` | Zero-dependency linter for skill/plugin repos: validates marketplace, plugin, and SKILL.md files and reports red errors / yellow warnings with the new way to fix them. |
| `package-health-check` | `package-health-check` | Checks npm packages for outdated, major-gap, and deprecated dependencies with red/yellow/green findings and upgrade guidance. |
| `ux-ui` | `ux-ui` | Full UX/UI package for SvelteKit: reference map, token system, 100+ item audit checklist, Svelte 4/5 patterns, color/typography/layout/motion guides, 55-pattern anti-slop catalog, app.css starter, 12 component recipes, review template and worked audit example. |
| `astro` | `astro-reading`, `bazi`, `vedic-astrology`, `western-astrology`, `human-design` | Astrology & self-reflection package with offline chart calculators (BaZi four pillars, Vedic/Jyotish, Western natal chart, Human Design bodygraph) and Thai-English interpretation references, report templates, plus a combined 4-system reading skill. |
| `prompt-tools` | `prompt` | Intent-first prompt builder: 6-step workflow (understand intent, separate goals/requirements/constraints, fill gaps neutrally, detect ambiguity & conflicts, draft a ready-to-use prompt, verify intent fidelity) with a heuristic prompt checker script and Thai-English references. |

## VS Code diagnostics

โฟลเดอร์ `tools/vscode-worlint` เป็น VS Code extension แสดงเส้นแดง/เหลืองใน Problems panel:

- ตรวจ skill/plugin (`SKILL.md`, `plugin.json`, `marketplace.json`) ด้วย `skill-lint`
- ตรวจ `package.json` ว่า package เก่า/deprecated ด้วย `package-health-check`

ติดตั้ง:

```powershell
powershell -ExecutionPolicy Bypass -File tools/vscode-worlint/install.ps1
```

จากนั้น reload VS Code และเปิด Problems panel (diagnostic แต่ละรายการมี "New way" บอกวิธีแก้/เขียนแบบใหม่)

## Slash command

ใช้ `skill-router` ผ่าน slash command ได้:

- **Claude Code (plugin):** `/plugin marketplace add worrrrrr/skills` แล้ว `/plugin install skill-router@worrrrrr-skills` จากนั้นเรียก `/skill-router:wormode <งาน>`
- **OpenCode:** คัดลอก `plugins/skill-router/commands/wormode.md` ไปที่ `~/.config/opencode/commands/wormode.md` (หรือ `.opencode/commands/wormode.md` ระดับโปรเจกต์) แล้วเรียก `/wormode <งาน>`
- **Codex:** เรียกผ่าน `$skill-router`

ตัวอย่าง:

```text
/wormode deploy api v2.3.0 ขึ้น production
```

## Repository layout

```text
.claude-plugin/
  marketplace.json        # plugin marketplace manifest (pluginRoot: ./plugins)
plugins/
  core/                   # plugin ที่มี skill เดียว: SKILL.md + assets/ references/ scripts/ อยู่ที่ root ของ plugin
    .claude-plugin/
      plugin.json         # ไม่มี key "skills" (flat single-skill plugin)
    SKILL.md
    assets/  references/  scripts/
  prompt-tools/           # plugin ชื่อไม่ซ้ำกับ skill
    .claude-plugin/
      plugin.json
    SKILL.md              # skill "prompt"
    assets/  references/  scripts/
  astro/                  # plugin ที่มีหลาย skill ใช้โฟลเดอร์ skills/<skill>/SKILL.md
    .claude-plugin/
      plugin.json
    skills/
      bazi/SKILL.md
      vedic-astrology/SKILL.md
      western-astrology/SKILL.md
      human-design/SKILL.md
      astro-reading/SKILL.md
.github/
  workflows/
    validate.yml          # CI: ตรวจสอบ manifest และ discovery ด้วย npx skills
```

## Adding a new plugin

1. **plugin ที่มี skill เดียว:** วาง `SKILL.md` (พร้อม assets/references/scripts) ไว้ที่ root ของ plugin → `plugins/<plugin-name>/SKILL.md` (frontmatter ต้องมี `name` และ `description`) โดยตั้งชื่อ plugin ไม่ซ้ำกับชื่อ skill
2. **plugin ที่มีหลาย skill:** วางที่ `plugins/<plugin-name>/skills/<skill-name>/SKILL.md`
3. เพิ่ม `plugins/<plugin-name>/.claude-plugin/plugin.json` (flat single-skill ไม่ต้องมี key `skills`; multi-skill ใส่ `"skills": ["./skills/<skill-name>", ...]`)
4. เพิ่ม entry ใน `.claude-plugin/marketplace.json`: `"source": "./<plugin-name>"` และ `"skills": ["./"]` สำหรับ flat single-skill หรือ `["./skills/<skill-name>"]` สำหรับ multi-skill
5. ทดสอบด้วย `npx skills add . --list` และ `node plugins/skill-lint/scripts/lint-skills.mjs .`

## License

MIT
