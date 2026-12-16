const vscode = require("vscode");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

let skillCollection;
let packageCollection;
let output;
let timers = new Map();
let runningSkills = false;
let runningPackages = false;

function workspaceRoot() {
  const folder = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
  if (folder) return folder.uri.fsPath;
  return process.cwd();
}

function scriptPath(root, context, kind) {
  const rel = kind === "skills"
    ? path.join("plugins", "skill-lint", "skills", "skill-lint", "scripts", "lint-skills.mjs")
    : path.join("plugins", "package-health-check", "skills", "package-health-check", "scripts", "check-packages.mjs");
  const candidates = [
    path.join(root, rel),
    path.resolve(context.extensionPath, "..", "..", rel),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function runNode(script, args, cwd) {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    const child = spawn("node", [script, ...args], { cwd, windowsHide: true });
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (err) => resolve({ ok: false, stdout, stderr: String(err.message || err) }));
    child.on("close", (code) => resolve({ ok: code === 0 || code === 1, code, stdout, stderr }));
  });
}

function makeRange(lineText, line, column) {
  const safeLine = Math.max(0, (line || 1) - 1);
  const endChar = lineText ? lineText.length : Math.max(1, column || 1);
  return new vscode.Range(safeLine, Math.max(0, (column || 1) - 1), safeLine, Math.max((column || 1), endChar));
}

function lineTextOf(file, line) {
  try {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    return lines[Math.max(0, (line || 1) - 1)] || "";
  } catch {
    return "";
  }
}

function toDiagnostics(root, items, severityMap) {
  const byFile = new Map();
  for (const item of items) {
    const file = path.isAbsolute(item.file) ? item.file : path.join(root, item.file);
    const lineText = lineTextOf(file, item.line);
    const range = makeRange(lineText, item.line, item.column);
    const severity = severityMap[item.severity] ?? vscode.DiagnosticSeverity.Warning;
    const message = item.suggestion ? item.message + "\nNew way: " + item.suggestion : item.message;
    const diag = new vscode.Diagnostic(range, message, severity);
    diag.source = "wor-lint";
    diag.code = item.rule;
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push(diag);
  }
  return byFile;
}

async function refreshSkills(context) {
  const cfg = vscode.workspace.getConfiguration("worLint");
  if (!cfg.get("checkSkills", true) || runningSkills) return;
  const root = workspaceRoot();
  const script = scriptPath(root, context, "skills");
  if (!script) {
    output.appendLine("wor-lint: skill linter script not found");
    return;
  }
  runningSkills = true;
  try {
    const res = await runNode(script, [root, "--json", "--no-color"], root);
    let data;
    try {
      data = JSON.parse(res.stdout.trim() || "{}");
    } catch {
      output.appendLine("wor-lint: could not parse skill linter output: " + res.stderr);
      return;
    }
    const byFile = toDiagnostics(root, data.diagnostics || [], {
      error: vscode.DiagnosticSeverity.Error,
      warning: vscode.DiagnosticSeverity.Warning,
      info: vscode.DiagnosticSeverity.Information,
    });
    skillCollection.clear();
    for (const [file, diags] of byFile) {
      skillCollection.set(vscode.Uri.file(file), diags);
    }
    output.appendLine("wor-lint skills: " + (data.summary?.errors ?? 0) + " errors, " + (data.summary?.warnings ?? 0) + " warnings");
  } finally {
    runningSkills = false;
  }
}

async function refreshPackages(context) {
  const cfg = vscode.workspace.getConfiguration("worLint");
  if (!cfg.get("checkPackages", true) || runningPackages) return;
  const root = workspaceRoot();
  if (!fs.existsSync(path.join(root, "package.json"))) {
    packageCollection.clear();
    return;
  }
  const script = scriptPath(root, context, "packages");
  if (!script) {
    output.appendLine("wor-lint: package checker script not found");
    return;
  }
  runningPackages = true;
  try {
    const res = await runNode(script, [root, "--json", "--no-color"], root);
    let data;
    try {
      data = JSON.parse(res.stdout.trim() || "{}");
    } catch {
      output.appendLine("wor-lint: could not parse package checker output: " + res.stderr);
      return;
    }
    const byFile = toDiagnostics(root, data.diagnostics || [], {
      error: vscode.DiagnosticSeverity.Error,
      warning: vscode.DiagnosticSeverity.Warning,
      info: vscode.DiagnosticSeverity.Information,
    });
    packageCollection.clear();
    for (const [file, diags] of byFile) {
      packageCollection.set(vscode.Uri.file(file), diags);
    }
    output.appendLine("wor-lint packages: " + (data.summary?.errors ?? 0) + " errors, " + (data.summary?.warnings ?? 0) + " warnings");
  } finally {
    runningPackages = false;
  }
}

function scheduleRefresh(context, kind) {
  const key = kind || "all";
  if (timers.has(key)) clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => {
    timers.delete(key);
    if (!kind || kind === "skills") refreshSkills(context);
    if (!kind || kind === "packages") refreshPackages(context);
  }, 400));
}

function activate(context) {
  output = vscode.window.createOutputChannel("Wor Lint");
  skillCollection = vscode.languages.createDiagnosticCollection("worLint-skills");
  packageCollection = vscode.languages.createDiagnosticCollection("worLint-packages");
  context.subscriptions.push(output, skillCollection, packageCollection);

  context.subscriptions.push(vscode.commands.registerCommand("worLint.run", async () => {
    await Promise.all([refreshSkills(context), refreshPackages(context)]);
    vscode.window.showInformationMessage("Wor Lint: checks finished. See Problems panel for red/yellow diagnostics.");
  }));

  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument((doc) => {
    const name = path.basename(doc.fileName);
    if (name === "SKILL.md" || name === "plugin.json" || name === "marketplace.json") scheduleRefresh(context, "skills");
    if (name === "package.json") scheduleRefresh(context, "packages");
  }));

  scheduleRefresh(context);
}

function deactivate() {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
}

module.exports = { activate, deactivate };
