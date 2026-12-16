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
  core/
    .claude-plugin/
      plugin.json
    skills/
      core/               # SKILL.md + agents/ assets/ references/ scripts/
  skill-creator/
    .claude-plugin/
      plugin.json
    skills/
      skill-creator/
.github/
  workflows/
    validate.yml          # CI: ตรวจสอบ manifest และ discovery ด้วย npx skills
```

## Adding a new plugin

1. สร้าง `plugins/<plugin-name>/skills/<skill-name>/SKILL.md` (frontmatter ต้องมี `name` และ `description`)
2. เพิ่ม `plugins/<plugin-name>/.claude-plugin/plugin.json`
3. เพิ่ม entry ของ plugin ใน `.claude-plugin/marketplace.json` โดยใส่ `"source": "./<plugin-name>"` และ `"skills": ["./skills/<skill-name>"]`
4. ทดสอบด้วย `npx skills add . --list`

## License

MIT
