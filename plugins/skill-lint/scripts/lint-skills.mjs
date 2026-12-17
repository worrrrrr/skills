#!/usr/bin/env node
// Skill/plugin linter for Claude Code plugin marketplace + Agent Skills repos.
// Zero dependencies. Node 22+.

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let rootArg = null;
let json = false;
let colorMode = "auto";
let maxWarnings = Infinity;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--json") json = true;
  else if (a === "--no-color") colorMode = "never";
  else if (a === "--color") colorMode = "always";
  else if (a === "--max-warnings") maxWarnings = Number(args[++i] ?? "0");
  else if (a === "--help" || a === "-h") {
    console.log("Usage: lint-skills [root] [--json] [--color|--no-color] [--max-warnings N]");
    process.exit(0);
  } else if (!a.startsWith("-")) rootArg = a;
}

const root = path.resolve(rootArg ?? process.cwd());
const useColor = colorMode === "always" || (colorMode === "auto" && process.stdout.isTTY && !process.env.NO_COLOR);
const c = {
  red: (s) => (useColor ? "\x1b[31m" + s + "\x1b[0m" : s),
  yellow: (s) => (useColor ? "\x1b[33m" + s + "\x1b[0m" : s),
  green: (s) => (useColor ? "\x1b[32m" + s + "\x1b[0m" : s),
  dim: (s) => (useColor ? "\x1b[2m" + s + "\x1b[0m" : s),
  bold: (s) => (useColor ? "\x1b[1m" + s + "\x1b[0m" : s),
};

const diagnostics = [];

function rel(file) {
  return path.relative(root, file).split(path.sep).join("/") || ".";
}

function lineOf(text, index) {
  if (index < 0) return 1;
  return text.slice(0, index).split(/\r?\n/).length;
}

function add(file, line, column, severity, rule, message, suggestion) {
  diagnostics.push({
    file: rel(file),
    line: Math.max(1, line || 1),
    column: Math.max(1, column || 1),
    severity,
    rule,
    message,
    suggestion: suggestion || "",
  });
}

function readText(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function readJson(file) {
  const text = readText(file);
  if (text == null) return { ok: false, missing: true, text: null, data: null };
  try {
    return { ok: true, missing: false, text, data: JSON.parse(text) };
  } catch (err) {
    JSON.parse(text); // get position message for wording
    return { ok: false, missing: false, text, data: null, error: err };
  }
}

function jsonErrorLine(text, message) {
  const m = /position (\d+)/.exec(message || "");
  return m ? lineOf(text, Number(m[1])) : 1;
}

function kebab(name) {
  return typeof name === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name);
}

function parseFrontmatter(text) {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!m) return null;
  const body = m[1];
  const offset = m.index + (m[0].startsWith("\uFEFF") ? 1 : 0) + 4;
  function field(key) {
    const re = new RegExp("^" + key + ":[ \\t]*(.*)$", "m");
    const hit = re.exec(body);
    if (!hit) return null;
    let value = hit[1].trim();
    const line = lineOf(text, offset + hit.index);
    const lineStart = text.lastIndexOf("\n", offset + hit.index) + 1;
    const column = offset + hit.index - lineStart + 1;
    if (/^[>|][+-]?$/.test(value)) {
      const rest = body.slice(hit.index + hit[0].length).split(/\r?\n/);
      const collected = [];
      for (const l of rest) {
        if (/^\s+/.test(l) || l.trim() === "") collected.push(l.trim());
        else break;
      }
      value = collected.join(" ").trim();
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    return { value, line, column };
  }
  return { body, name: field("name"), description: field("description") };
}

function collectSkillDirs(pluginBase) {
  const dirs = [];
  // A single-skill plugin may keep SKILL.md at the plugin root (flat layout).
  if (fs.existsSync(path.join(pluginBase, "SKILL.md"))) return [pluginBase];
  const skillsRoot = path.join(pluginBase, "skills");
  if (!fs.existsSync(skillsRoot)) return dirs;
  for (const entry of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(skillsRoot, entry.name);
    if (fs.existsSync(path.join(dir, "SKILL.md"))) dirs.push(dir);
  }
  return dirs;
}

function lintSkill(skillDir, expectedName) {
  const skillMd = path.join(skillDir, "SKILL.md");
  const text = readText(skillMd);
  if (text == null) {
    add(skillMd, 1, 1, "error", "missing-skill-md", "SKILL.md is missing.", "Create SKILL.md with frontmatter: name and description.");
    return null;
  }
  const folder = path.basename(skillDir);
  const fm = parseFrontmatter(text);
  if (!fm) {
    add(skillMd, 1, 1, "error", "frontmatter-missing", "SKILL.md does not start with YAML frontmatter.", "Start the file with ---, name: kebab-case-name, description: what it does and when to use it, then ---.");
    return null;
  }
  const name = fm.name?.value ?? "";
  if (!fm.name) {
    add(skillMd, 1, 1, "error", "name-missing", "Frontmatter has no name.", "Add name: " + folder + " (lowercase, hyphens only).");
  } else {
    if (!kebab(name)) {
      add(skillMd, fm.name.line, fm.name.column, "error", "name-format", "Skill name \"" + name + "\" must be lowercase kebab-case.", "Rename to lowercase letters/digits with single hyphens, e.g. my-skill.");
    }
    if (expectedName !== null && name !== folder) {
      add(skillMd, fm.name.line, fm.name.column, "warning", "name-folder-mismatch", "Skill name \"" + name + "\" does not match folder \"" + folder + "\".", "Set name: " + folder + " or rename the folder to " + name + ".");
    }
    if (expectedName && name !== expectedName) {
      add(skillMd, fm.name.line, fm.name.column, "warning", "name-manifest-mismatch", "Skill name \"" + name + "\" differs from plugin manifest path name \"" + expectedName + "\".", "Use the same name in folder, frontmatter, and plugin manifest.");
    }
  }
  const rawDescMatch = /^description:[ \\t]*(.*)$/m.exec(fm.body);
  const rawDesc = rawDescMatch ? rawDescMatch[1].trim() : "";
  if (rawDesc && !rawDesc.startsWith('"') && !rawDesc.startsWith("'") && !/^[>|][+-]?$/.test(rawDesc) && rawDesc.includes(": ")) {
    const line = lineOf(text, text.indexOf(rawDescMatch[0]));
    add(skillMd, line, 1, "error", "yaml-description-colon", "Unquoted description contains \": \", which YAML parses as a mapping and breaks skill discovery.", "Replace the colon with a period/dash or wrap the whole description in quotes.");
  }
  if (!fm.description) {
    add(skillMd, 1, 1, "error", "description-missing", "Frontmatter has no description.", "Add description: <what it does>. Use when <trigger situations and phrases>.");
  } else {
    const desc = fm.description.value;
    if (desc.length < 40) {
      add(skillMd, fm.description.line, fm.description.column, "warning", "description-short", "Description is only " + desc.length + " characters, so triggers may be unclear.", "Describe the capability and when to use it in 1-3 sentences, e.g. \"Use when the user asks to ...\"");
    }
    if (!/(use when|when the user|when asked|when starting|when a task|trigger|เรียกใช้เมื่อ|ใช้เมื่อ|เมื่อผู้ใช้)/i.test(desc)) {
      add(skillMd, fm.description.line, fm.description.column, "warning", "description-trigger", "Description does not say when to use the skill.", "Add trigger conditions: \"Use when the user asks to ...\" or \"เรียกใช้เมื่อ ...\"");
    }
  }
  const lineCount = text.split(/\r?\n/).length;
  if (lineCount > 500) {
    add(skillMd, 1, 1, "warning", "skill-too-long", "SKILL.md is " + lineCount + " lines; keep it focused (300-500 lines max).", "Move detailed material into references/, scripts/, or assets/ and link it from SKILL.md.");
  }
  const refRe = /`((?:references|assets|scripts|agents|playbooks|principles)\/[A-Za-z0-9_.\-\/]+)`/g;
  let m;
  while ((m = refRe.exec(text))) {
    const ref = m[1];
    if (ref.includes("*") || ref.includes("<")) continue;
    const target = path.join(skillDir, ref);
    if (!fs.existsSync(target)) {
      add(skillMd, lineOf(text, m.index), 1, "error", "broken-reference", "Referenced bundled file \"" + ref + "\" does not exist.", "Create " + ref + " relative to " + rel(skillDir) + "/ or update the path in SKILL.md.");
    }
  }
  return { name: name || folder, skillMd };
}

const seenSkillNames = new Map();
const registeredPlugins = new Map();

const marketplacePath = path.join(root, ".claude-plugin", "marketplace.json");
if (fs.existsSync(marketplacePath)) {
  const mp = readJson(marketplacePath);
  if (!mp.ok) {
    add(marketplacePath, mp.text ? jsonErrorLine(mp.text, mp.error?.message) : 1, 1, "error", "json-invalid", "marketplace.json is not valid JSON: " + (mp.error?.message ?? ""), "Fix the JSON syntax (quotes, commas, brackets).");
  } else {
    const data = mp.data;
    if (!kebab(data.name)) {
      add(marketplacePath, 1, 1, "error", "marketplace-name", "Marketplace name must be lowercase kebab-case.", "Set \"name\": \"your-name-skills\".");
    }
    if (!data.owner || !data.owner.name) {
      add(marketplacePath, 1, 1, "warning", "owner-missing", "Marketplace has no owner.name.", "Add \"owner\": { \"name\": \"your-github-handle\" }.");
    }
    const pluginRoot = data.metadata?.pluginRoot ?? "";
    if (pluginRoot && !pluginRoot.startsWith("./")) {
      add(marketplacePath, 1, 1, "error", "plugin-root", "metadata.pluginRoot must start with ./", "Use \"pluginRoot\": \"./plugins\".");
    }
    const plugins = Array.isArray(data.plugins) ? data.plugins : [];
    if (plugins.length === 0) {
      add(marketplacePath, 1, 1, "warning", "no-plugins", "Marketplace declares no plugins.", "Add plugin entries: { name, source: \"./name\", skills: [\"./skills/name\"] }.");
    }
    for (const plugin of plugins) {
      if (!plugin?.name || !kebab(plugin.name)) {
        add(marketplacePath, 1, 1, "error", "plugin-name", "Plugin entry needs a lowercase kebab-case name.", "Set plugin \"name\": \"my-plugin\".");
        continue;
      }
      if (!plugin.source || typeof plugin.source !== "string" || !plugin.source.startsWith("./")) {
        add(marketplacePath, 1, 1, "error", "plugin-source", "Plugin \"" + plugin.name + "\" source must start with ./", "Set \"source\": \"./" + plugin.name + "\" (relative to pluginRoot).");
        continue;
      }
      const pluginBase = path.resolve(root, pluginRoot, plugin.source);
      if (!fs.existsSync(pluginBase)) {
        add(marketplacePath, 1, 1, "error", "plugin-source-missing", "Plugin source \"" + plugin.source + "\" does not exist.", "Create directory " + rel(pluginBase) + "/ with .claude-plugin/plugin.json and skills/.");
        continue;
      }
      registeredPlugins.set(pluginBase, plugin);
      const pjPath = path.join(pluginBase, ".claude-plugin", "plugin.json");
      if (!fs.existsSync(pjPath)) {
        add(pjPath, 1, 1, "error", "plugin-json-missing", "Plugin \"" + plugin.name + "\" has no .claude-plugin/plugin.json.", "Add .claude-plugin/plugin.json with name, version, description, and skills.");
      } else {
        const pj = readJson(pjPath);
        if (!pj.ok) {
          add(pjPath, pj.text ? jsonErrorLine(pj.text, pj.error?.message) : 1, 1, "error", "json-invalid", "plugin.json is not valid JSON: " + (pj.error?.message ?? ""), "Fix the JSON syntax.");
        } else if (pj.data.name !== plugin.name) {
          add(pjPath, 1, 1, "warning", "plugin-name-mismatch", "plugin.json name \"" + pj.data.name + "\" differs from marketplace entry \"" + plugin.name + "\".", "Use the same name in both files.");
        }
      }
      const skillPaths = Array.isArray(plugin.skills) ? plugin.skills : [];
      if (skillPaths.length === 0 && collectSkillDirs(pluginBase).length > 0) {
        add(marketplacePath, 1, 1, "warning", "plugin-skills-unlisted", "Plugin \"" + plugin.name + "\" has skills but no skills array in marketplace.json, so npx skills will not group them under the plugin.", "Add \"skills\": [\"./skills/<skill-name>\"] to the plugin entry.");
      }
      for (const sp of skillPaths) {
        if (typeof sp !== "string" || !sp.startsWith("./")) {
          add(marketplacePath, 1, 1, "error", "skill-path-format", "Skill path in plugin \"" + plugin.name + "\" must start with ./", "Use \"./skills/<skill-name>\" (path to the skill folder containing SKILL.md).");
          continue;
        }
        const skillDir = path.resolve(pluginBase, sp);
        if (!fs.existsSync(path.join(skillDir, "SKILL.md"))) {
          add(marketplacePath, 1, 1, "error", "skill-path-missing", "Skill path \"" + sp + "\" in plugin \"" + plugin.name + "\" has no SKILL.md.", "Create " + rel(skillDir) + "/SKILL.md or fix the path (it points at the skill folder, e.g. ./skills/my-skill).");
        }
      }
    }
  }
} else {
  add(marketplacePath, 1, 1, "warning", "marketplace-missing", "No .claude-plugin/marketplace.json found.", "Add a marketplace manifest to expose plugins to npx skills and Claude Code.");
}

const pluginsRoot = path.join(root, "plugins");
if (fs.existsSync(pluginsRoot)) {
  for (const entry of fs.readdirSync(pluginsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pluginBase = path.join(pluginsRoot, entry.name);
    const pjPath = path.join(pluginBase, ".claude-plugin", "plugin.json");
    if (!fs.existsSync(pjPath)) {
      add(pluginBase, 1, 1, "error", "plugin-json-missing", "Plugin folder \"plugins/" + entry.name + "\" has no .claude-plugin/plugin.json.", "Create plugins/" + entry.name + "/.claude-plugin/plugin.json with name, version, description, and skills.");
    } else if (!registeredPlugins.has(pluginBase)) {
      add(pjPath, 1, 1, "warning", "orphan-plugin", "Plugin \"" + entry.name + "\" is not registered in .claude-plugin/marketplace.json.", "Add an entry to .claude-plugin/marketplace.json: { \"name\": \"" + entry.name + "\", \"source\": \"./" + entry.name + "\", \"skills\": [\"./skills/" + entry.name + "\"] }.");
      registeredPlugins.set(pluginBase, null);
    }
  }
}

for (const pluginBase of registeredPlugins.keys()) {
  const pjPath = path.join(pluginBase, ".claude-plugin", "plugin.json");
  if (fs.existsSync(pjPath)) {
    const pj = readJson(pjPath);
    if (pj.ok) {
      if (!kebab(pj.data.name)) add(pjPath, 1, 1, "error", "plugin-name-format", "Plugin name must be lowercase kebab-case.", "Use lowercase letters, digits, and hyphens.");
      if (!pj.data.version) add(pjPath, 1, 1, "warning", "plugin-version-missing", "plugin.json has no version.", "Add \"version\": \"1.0.0\" (semver).");
      else if (!/^\d+\.\d+\.\d+/.test(String(pj.data.version))) add(pjPath, 1, 1, "warning", "plugin-version-format", "Plugin version \"" + pj.data.version + "\" is not semver.", "Use semver like \"1.0.0\".");
      for (const sp of Array.isArray(pj.data.skills) ? pj.data.skills : []) {
        if (typeof sp !== "string" || !sp.startsWith("./")) {
          add(pjPath, 1, 1, "warning", "plugin-skill-path", "plugin.json skills entry should start with ./", "Use \"./skills/<skill-name>\".");
        } else {
          const skillDir = path.resolve(pluginBase, sp);
          if (!fs.existsSync(path.join(skillDir, "SKILL.md"))) add(pjPath, 1, 1, "warning", "plugin-skill-missing", "plugin.json skills path \"" + sp + "\" has no SKILL.md.", "Create that skill folder or fix the path.");
        }
      }
    }
  }
  for (const skillDir of collectSkillDirs(pluginBase)) {
    const isFlat = path.resolve(skillDir) === path.resolve(pluginBase);
    const skill = lintSkill(skillDir, isFlat ? null : path.basename(skillDir));
    if (!skill) continue;
    if (seenSkillNames.has(skill.name)) {
      add(skill.skillMd, 1, 1, "error", "duplicate-skill-name", "Skill name \"" + skill.name + "\" is also used at " + seenSkillNames.get(skill.name) + ".", "Rename one skill so npx skills and agents do not collide.");
    } else {
      seenSkillNames.set(skill.name, rel(skill.skillMd));
    }
  }
}

// Root-level skills/ fallback (standard Agent Skills layout)
const rootSkills = path.join(root, "skills");
if (fs.existsSync(rootSkills) && fs.statSync(rootSkills).isDirectory()) {
  for (const entry of fs.readdirSync(rootSkills, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillDir = path.join(rootSkills, entry.name);
    if (!fs.existsSync(path.join(skillDir, "SKILL.md"))) continue;
    const skill = lintSkill(skillDir, entry.name);
    if (skill && seenSkillNames.has(skill.name)) {
      add(skill.skillMd, 1, 1, "error", "duplicate-skill-name", "Skill name \"" + skill.name + "\" is also used at " + seenSkillNames.get(skill.name) + ".", "Rename one skill so names do not collide.");
    } else if (skill) {
      seenSkillNames.set(skill.name, rel(skill.skillMd));
    }
  }
}

if (seenSkillNames.size === 0 && diagnostics.every((d) => d.rule !== "marketplace-missing")) {
  add(root, 1, 1, "warning", "no-skills-found", "No skills discovered in plugins/*/skills/*/SKILL.md or skills/*/SKILL.md.", "Create plugins/<plugin>/skills/<skill>/SKILL.md and register it in .claude-plugin/marketplace.json.");
}

diagnostics.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column || a.rule.localeCompare(b.rule));
const summary = {
  errors: diagnostics.filter((d) => d.severity === "error").length,
  warnings: diagnostics.filter((d) => d.severity === "warning").length,
  infos: diagnostics.filter((d) => d.severity === "info").length,
};

if (json) {
  console.log(JSON.stringify({ root, diagnostics, summary }, null, 2));
} else {
  for (const d of diagnostics) {
    const tag = d.severity === "error" ? c.red("✖ error") : c.yellow("⚠ warn ");
    console.log(tag + " " + c.dim("[" + d.rule + "]") + " " + d.file + ":" + d.line + ":" + d.column);
    console.log("  " + d.message);
    if (d.suggestion) console.log("  " + c.green("New way: " + d.suggestion));
  }
  if (diagnostics.length > 0) console.log("");
  const msg = summary.errors + " error(s), " + summary.warnings + " warning(s)";
  console.log(summary.errors > 0 ? c.red(msg) : summary.warnings > 0 ? c.yellow(msg) : c.green("✓ " + msg));
}

if (summary.errors > 0 || summary.warnings > maxWarnings) process.exit(1);
process.exit(0);
