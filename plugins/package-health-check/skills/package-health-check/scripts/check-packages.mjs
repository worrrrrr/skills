#!/usr/bin/env node
// Dependency checker: outdated / major-gap / deprecated packages with red-yellow-green output.
// Works for npm projects (package.json). Zero dependencies. Node 22+.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const args = process.argv.slice(2);
let projectArg = null;
let json = false;
let colorMode = "auto";
let skipDeprecated = false;
for (const a of args) {
  if (a === "--json") json = true;
  else if (a === "--no-color") colorMode = "never";
  else if (a === "--color") colorMode = "always";
  else if (a === "--skip-deprecated") skipDeprecated = true;
  else if (a === "--help" || a === "-h") {
    console.log("Usage: check-packages [projectDir] [--json] [--color|--no-color] [--skip-deprecated]");
    process.exit(0);
  } else if (!a.startsWith("-")) projectArg = a;
}

const projectDir = path.resolve(projectArg ?? process.cwd());
const pkgPath = path.join(projectDir, "package.json");
const useColor = colorMode === "always" || (colorMode === "auto" && process.stdout.isTTY && !process.env.NO_COLOR);
const c = {
  red: (s) => (useColor ? "\x1b[31m" + s + "\x1b[0m" : s),
  yellow: (s) => (useColor ? "\x1b[33m" + s + "\x1b[0m" : s),
  green: (s) => (useColor ? "\x1b[32m" + s + "\x1b[0m" : s),
  dim: (s) => (useColor ? "\x1b[2m" + s + "\x1b[0m" : s),
  bold: (s) => (useColor ? "\x1b[1m" + s + "\x1b[0m" : s),
};

const diagnostics = [];

function add(line, column, severity, rule, packageName, message, suggestion, extra = {}) {
  diagnostics.push({
    file: "package.json",
    line: Math.max(1, line || 1),
    column: Math.max(1, column || 1),
    severity,
    rule,
    package: packageName,
    message,
    suggestion,
    ...extra,
  });
}

function runNpm(npmArgs, timeoutMs = 60000) {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let done = false;
    const child = process.platform === "win32"
      ? spawn(["npm", ...npmArgs.map((a) => '"' + String(a).replace(/"/g, '\\"') + '"')].join(" "), {
          cwd: projectDir,
          shell: true,
          windowsHide: true,
        })
      : spawn("npm", npmArgs, { cwd: projectDir, windowsHide: true });
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        try { child.kill(); } catch {}
        resolve({ ok: false, stdout, stderr: stderr + "\n(timeout)", code: null });
      }
    }, timeoutMs);
    child.stdout?.on("data", (d) => (stdout += d.toString()));
    child.stderr?.on("data", (d) => (stderr += d.toString()));
    child.on("error", (err) => {
      if (!done) {
        done = true;
        clearTimeout(timer);
        resolve({ ok: false, stdout, stderr: String(err?.message ?? err), code: null });
      }
    });
    child.on("close", (code) => {
      if (!done) {
        done = true;
        clearTimeout(timer);
        resolve({ ok: true, stdout, stderr, code });
      }
    });
  });
}

function parseSemver(v) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(v ?? ""));
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

function cleanVersion(spec) {
  const m = /(\d+)\.(\d+)\.(\d+(?:-[0-9A-Za-z.-]+)?)/.exec(String(spec ?? ""));
  return m ? m[0] : null;
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

if (!fs.existsSync(pkgPath)) {
  if (json) {
    console.log(JSON.stringify({ projectDir, diagnostics: [{ file: "package.json", line: 1, column: 1, severity: "error", rule: "package-json-missing", message: "package.json not found in " + projectDir, suggestion: "Run from a Node project directory or pass the project path." }], summary: { checked: 0, upToDate: 0, warnings: 0, errors: 1 }, packages: [] }, null, 2));
  } else {
    console.log(c.red("✖ error [package-json-missing] package.json not found in " + projectDir));
    console.log("  " + c.green("New way: Run from a Node project directory or pass the project path."));
  }
  process.exit(1);
}

let pkgText;
let pkg;
try {
  pkgText = fs.readFileSync(pkgPath, "utf8");
  pkg = JSON.parse(pkgText);
} catch (err) {
  const d = { file: "package.json", line: 1, column: 1, severity: "error", rule: "package-json-invalid", message: "package.json is not valid JSON: " + err.message, suggestion: "Fix the JSON syntax first." };
  if (json) console.log(JSON.stringify({ projectDir, diagnostics: [d], summary: { checked: 0, upToDate: 0, warnings: 0, errors: 1 }, packages: [] }, null, 2));
  else {
    console.log(c.red("✖ error [package-json-invalid] package.json is not valid JSON"));
    console.log("  " + c.green("New way: Fix the JSON syntax first."));
  }
  process.exit(1);
}
const pkgLines = pkgText.split(/\r?\n/);

function locateDep(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp('"' + escaped + '"\\s*:');
  for (let i = 0; i < pkgLines.length; i++) {
    const m = re.exec(pkgLines[i]);
    if (m) return { line: i + 1, column: m.index + 1 };
  }
  return { line: 1, column: 1 };
}

const sections = ["dependencies", "devDependencies", "optionalDependencies"];
const deps = [];
for (const section of sections) {
  for (const [name, declared] of Object.entries(pkg[section] ?? {})) {
    deps.push({ name, declared: String(declared), section });
  }
}
const depByName = new Map(deps.map((d) => [d.name, d]));

const outdatedRes = await runNpm(["outdated", "--json", "--long"], 90000);
let outdated = {};
let npmAvailable = outdatedRes.ok;
if (outdatedRes.ok) {
  try {
    const parsed = JSON.parse(outdatedRes.stdout.trim() || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) outdated = parsed;
  } catch {
    outdated = {};
  }
}

function installedVersion(name) {
  const p = path.join(projectDir, "node_modules", ...name.split("/"), "package.json");
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")).version ?? null;
  } catch {
    return null;
  }
}

const packages = [];
const deprecationJobs = [];

for (const dep of deps) {
  const entry = outdated[dep.name] ?? null;
  const installed = installedVersion(dep.name);
  const current = installed ?? entry?.current ?? null;
  const wanted = entry?.wanted ?? null;
  const latest = entry?.latest ?? null;
  const target = current ?? wanted ?? cleanVersion(dep.declared) ?? dep.declared;
  const loc = locateDep(dep.name);
  const info = { name: dep.name, section: dep.section, declared: dep.declared, current, wanted, latest, status: "ok", deprecation: null };
  packages.push(info);

  const deprecationVersion = current ?? wanted ?? cleanVersion(dep.declared) ?? (latest && latest !== "*" ? latest : null);
  if (!skipDeprecated && npmAvailable && deprecationVersion) {
    deprecationJobs.push({ dep, info, loc, version: deprecationVersion });
  }

  const latestSem = parseSemver(latest);
  const targetSem = parseSemver(target);
  if (latest && targetSem && latestSem && latestSem.major > targetSem.major) {
    info.status = "error";
    info.reason = "major-outdated";
    const flag = dep.section === "devDependencies" ? " -D" : "";
    add(loc.line, loc.column, "error", "major-outdated", dep.name,
      dep.name + " " + target + " is behind latest " + latest + " (major version gap).",
      "npm install" + flag + " " + dep.name + "@latest, then read the breaking-change migration guide and run the project tests. Upgrade across majors with the migration notes instead of staying on the old API.",
      { current: target, wanted, latest, section: dep.section });
  } else if (entry && latest && (wanted !== target || latest !== target || compareSemver(latest, target) > 0)) {
    info.status = "warning";
    info.reason = "outdated-package";
    const flag = dep.section === "devDependencies" ? " -D" : "";
    add(loc.line, loc.column, "warning", "outdated-package", dep.name,
      dep.name + " " + target + " has an update (wanted " + (wanted ?? target) + ", latest " + latest + ").",
      "npm update " + dep.name + " for the safe range, or npm install" + flag + " " + dep.name + "@latest for the newest version.",
      { current: target, wanted, latest, section: dep.section });
  }
}

if (deprecationJobs.length > 0) {
  const results = await mapLimit(deprecationJobs, 6, async (job) => {
    const res = await runNpm(["view", job.dep.name + "@" + job.version, "deprecated", "--json"], 20000);
    if (!res.ok || res.code !== 0) return { job, msg: null };
    const raw = res.stdout.trim();
    if (!raw || raw === "undefined" || raw === "null") return { job, msg: null };
    try {
      const parsed = JSON.parse(raw);
      const msg = Array.isArray(parsed) ? parsed.filter(Boolean).join(" ") : typeof parsed === "string" ? parsed : null;
      return { job, msg: msg || null };
    } catch {
      return { job, msg: raw.replace(/^"|"$/g, "") || null };
    }
  });
  for (const { job, msg } of results) {
    if (!msg) continue;
    const { dep, info, loc } = job;
    info.deprecation = msg;
    info.status = "error";
    info.reason = "deprecated-package";
    const flag = dep.section === "devDependencies" ? " -D" : "";
    const upgrade = info.latest && info.latest !== job.version ? " Upgrade with: npm install" + flag + " " + dep.name + "@latest." : "";
    add(loc.line, loc.column, "error", "deprecated-package", dep.name,
      dep.name + "@" + job.version + " is deprecated: " + msg,
      "Stop using " + dep.name + "@" + job.version + "." + upgrade + " If the package itself is dead, migrate to its maintained replacement and update imports.",
      { current: job.version, wanted: info.wanted, latest: info.latest, section: dep.section });
  }
}

if (!npmAvailable) {
  add(1, 1, "error", "npm-unavailable", null,
    "Could not run npm to check outdated packages: " + (outdatedRes.stderr || "npm failed").slice(0, 300),
    "Install Node/npm and run from the project that has package.json, then retry.");
}

diagnostics.sort((a, b) => a.line - b.line || a.column - b.column || a.rule.localeCompare(b.rule));
const summary = {
  checked: packages.length,
  upToDate: packages.filter((p) => p.status === "ok").length,
  warnings: diagnostics.filter((d) => d.severity === "warning").length,
  errors: diagnostics.filter((d) => d.severity === "error").length,
};

if (json) {
  console.log(JSON.stringify({ projectDir, diagnostics, summary, packages }, null, 2));
} else {
  console.log(c.bold("Package health check: " + (pkg.name ?? path.basename(projectDir))));
  if (packages.length === 0) console.log(c.dim("  No dependencies found in package.json."));
  for (const p of packages) {
    const loc = locateDep(p.name);
    const prefix = p.file ?? ("package.json:" + loc.line);
    if (p.status === "error") {
      console.log(c.red("✖ error") + " " + p.name + " " + c.dim("[" + (p.reason ?? "error") + "]"));
    } else if (p.status === "warning") {
      console.log(c.yellow("⚠ warn ") + " " + p.name + " " + c.dim("[" + (p.reason ?? "outdated") + "]"));
    } else {
      console.log(c.green("✓ ok   ") + " " + p.name + " " + c.dim(p.current ?? p.declared));
    }
  }
  if (diagnostics.length > 0) console.log("");
  for (const d of diagnostics) {
    const tag = d.severity === "error" ? c.red("✖ error") : c.yellow("⚠ warn ");
    console.log(tag + " " + c.dim("[" + d.rule + "]") + " " + d.file + ":" + d.line + ":" + d.column);
    console.log("  " + d.message);
    if (d.suggestion) console.log("  " + c.green("New way: " + d.suggestion));
  }
  if (diagnostics.length > 0) console.log("");
  console.log("Checked " + summary.checked + " package(s): " + summary.upToDate + " up to date, " + summary.warnings + " warning(s), " + summary.errors + " error(s).");
}

if (summary.errors > 0) process.exit(1);
process.exit(0);
