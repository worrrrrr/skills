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
