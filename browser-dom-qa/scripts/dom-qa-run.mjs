#!/usr/bin/env node
/**
 * dom-qa-run.mjs
 * Real-browser Playwright QA runner driven by a JSON scenario.
 *
 * Usage:
 *   node dom-qa-run.mjs --scenario qa/composer.json [--out qa-artifacts/run] [--headed]
 *                       [--browser chromium|firefox|webkit] [--base-url http://localhost:5173]
 *
 * Exit: 0 = pass, 1 = failed step/check, 2 = setup error.
 */
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

const argv = process.argv.slice(2);
function arg(name, fallback) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback;
}
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Usage: node dom-qa-run.mjs --scenario <file.json> [--out <dir>] [--headed] [--browser chromium|firefox|webkit] [--base-url <url>]');
  process.exit(0);
}

const scenarioPath = arg('scenario', null);
if (!scenarioPath) {
  console.error('Missing --scenario <file.json>');
  process.exit(2);
}

let scenario;
try {
  scenario = JSON.parse(await readFile(resolve(scenarioPath), 'utf8'));
} catch (error) {
  console.error('Cannot read scenario: ' + error.message);
  process.exit(2);
}
if (!scenario || !Array.isArray(scenario.steps) || scenario.steps.length === 0) {
  console.error('Scenario must contain a non-empty steps array.');
  process.exit(2);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = resolve(arg('out', join('qa-artifacts', 'run-' + stamp)));
await mkdir(outDir, { recursive: true });

const headed = argv.includes('--headed');
const browserName = arg('browser', 'chromium');
const baseUrl = arg('base-url', scenario.baseUrl || 'http://localhost:3000');
const timeout = Number(arg('timeout', scenario.timeoutMs || 10000));
if (!Number.isFinite(timeout) || timeout <= 0) {
  console.error('Invalid timeout.');
  process.exit(2);
}

let playwright;
try {
  playwright = await import('playwright');
} catch {
  try {
    playwright = await import('@playwright/test');
  } catch {
    console.error('Playwright not found. Install it first:');
    console.error('  bun add -D playwright && bunx playwright install chromium');
    console.error('  # or: npm i -D playwright && npx playwright install chromium');
    process.exit(2);
  }
}
const browserType = playwright[browserName];
if (!browserType) {
  console.error('Unknown browser "' + browserName + '". Use chromium, firefox, or webkit.');
  process.exit(2);
}

const ignoreConsole = Array.isArray(scenario.ignoreConsolePatterns) ? scenario.ignoreConsolePatterns : ['favicon.ico'];
const ignoreRequest = Array.isArray(scenario.ignoreRequestPatterns) ? scenario.ignoreRequestPatterns : ['favicon.ico'];
function ignored(text, patterns) {
  return patterns.some((p) => String(text).includes(p));
}
function slug(value) {
  return String(value || 'step').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'step';
}
function selectorFor(step) {
  if (step.testId) return '[data-testid="' + String(step.testId).replace(/"/g, '\\"') + '"]';
  if (step.selector) return step.selector;
  throw new Error('Step needs testId or selector: ' + JSON.stringify(step));
}
function locatorFor(page, step) {
  const loc = page.locator(selectorFor(step));
  return typeof step.nth === 'number' ? loc.nth(step.nth) : loc.first();
}
function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}
async function pollUntil(fn, label, limit) {
  const deadline = Date.now() + (limit || timeout);
  let last = null;
  while (Date.now() <= deadline) {
    try {
      const result = await fn();
      if (result === true) return;
      last = result;
    } catch (error) {
      last = error.message;
    }
    await sleep(50);
  }
  throw new Error(label + ' timed out after ' + (limit || timeout) + 'ms; last=' + JSON.stringify(last));
}

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const httpErrors = [];
const requests = [];
const screenshots = [];
let browser;
let page;

async function runStep(step, index) {
  switch (step.action) {
    case 'goto':
      await page.goto(step.url || '/', { waitUntil: step.waitUntil || 'load' });
      return;
    case 'click':
      await locatorFor(page, step).click({
        button: step.button || 'left',
        clickCount: step.clickCount || 1,
        timeout
      });
      return;
    case 'dblclick':
      await locatorFor(page, step).dblclick({ timeout });
      return;
    case 'hover':
      await locatorFor(page, step).hover({ timeout });
      return;
    case 'type': {
      if (step.testId || step.selector) {
        const target = locatorFor(page, step);
        await target.click({ timeout });
        if (step.clear) await target.fill('');
      } else if (step.clear) {
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Backspace');
      }
      if (step.text) await page.keyboard.type(String(step.text), { delay: step.delay ?? 15 });
      return;
    }
    case 'fill':
      await locatorFor(page, step).fill(String(step.text ?? ''));
      return;
    case 'press':
      if (step.testId || step.selector) await locatorFor(page, step).press(step.key, { timeout });
      else await page.keyboard.press(step.key);
      return;
    case 'keyboardType':
      await page.keyboard.type(String(step.text ?? ''), { delay: step.delay ?? 15 });
      return;
    case 'selectOption':
      await locatorFor(page, step).selectOption(step.value);
      return;
    case 'waitFor':
      await locatorFor(page, step).waitFor({ state: step.state || 'visible', timeout });
      return;
    case 'expectVisible':
      await locatorFor(page, step).waitFor({ state: 'visible', timeout });
      return;
    case 'expectHidden':
      await locatorFor(page, step).waitFor({ state: 'hidden', timeout });
      return;
    case 'expectCount': {
      const loc = page.locator(selectorFor(step));
      await pollUntil(async () => {
        const count = await loc.count();
        if (typeof step.equals === 'number') return count === step.equals;
        if (typeof step.atLeast === 'number' && count < step.atLeast) return false;
        if (typeof step.atMost === 'number' && count > step.atMost) return false;
        return true;
      }, 'expectCount ' + JSON.stringify(step.testId || step.selector));
      return;
    }
    case 'expectSingleActive': {
      let selector = step.selector || '[data-active="true"]';
      if (step.scope) {
        const scopeSelector = typeof step.scope === 'string' && step.scope.startsWith('[')
          ? step.scope
          : '[data-testid="' + String(step.scope).replace(/"/g, '\\"') + '"]';
        selector = scopeSelector + ' ' + selector;
      }
      const loc = page.locator(selector);
      await pollUntil(async () => (await loc.count()) === 1,
        'expectSingleActive ' + selector);
      return;
    }
    case 'expectText': {
      const loc = locatorFor(page, step);
      await pollUntil(async () => {
        const text = await loc.innerText({ timeout: 1000 });
        if (typeof step.equals === 'string') return text.trim() === step.equals;
        return text.includes(String(step.contains ?? step.text ?? ''));
      }, 'expectText ' + JSON.stringify(step.testId || step.selector));
      return;
    }
    case 'expectNotText': {
      const loc = page.locator(selectorFor(step));
      await pollUntil(async () => {
        if ((await loc.count()) === 0) return true;
        const text = await loc.first().innerText({ timeout: 1000 });
        return !text.includes(String(step.text ?? ''));
      }, 'expectNotText ' + JSON.stringify(step.testId || step.selector));
      return;
    }
    case 'expectTextCount': {
      let scope = page;
      if (step.scope) {
        const scopeIsSelector = String(step.scope).includes('[') || String(step.scope).includes(' ');
        const scopeSelector = scopeIsSelector
          ? String(step.scope)
          : '[data-testid="' + String(step.scope).replace(/"/g, '\\"') + '"]';
        scope = page.locator(scopeSelector);
      }
      const loc = scope.getByText(String(step.text), { exact: step.exact !== false });
      await pollUntil(async () => (await loc.count()) === (typeof step.equals === 'number' ? step.equals : 1),
        'expectTextCount "' + step.text + '"');
      return;
    }
    case 'expectAttribute': {
      const loc = locatorFor(page, step);
      await pollUntil(async () => {
        const value = await loc.getAttribute(step.name);
        if (value === null) return 'attribute missing';
        if (typeof step.equals === 'string') return value === step.equals;
        if (typeof step.contains === 'string') return value.includes(step.contains);
        return true;
      }, 'expectAttribute ' + step.name);
      return;
    }
    case 'expectInputValue': {
      const loc = locatorFor(page, step);
      await pollUntil(async () => {
        const value = await loc.inputValue();
        if (typeof step.equals === 'string') return value === step.equals;
        if (typeof step.contains === 'string') return value.includes(step.contains);
        return true;
      }, 'expectInputValue');
      return;
    }
    case 'expectInputValueNotContains': {
      const loc = locatorFor(page, step);
      await pollUntil(async () => {
        const value = await loc.inputValue();
        return !value.includes(String(step.text ?? ''));
      }, 'expectInputValueNotContains ' + JSON.stringify(step.text));
      return;
    }
    case 'expectNoRawTokenInInput': {
      const loc = locatorFor(page, step);
      const tokens = Array.isArray(step.tokens) ? step.tokens : ['@'];
      await pollUntil(async () => {
        const value = await loc.inputValue();
        return !tokens.some((token) => value.includes(token));
      }, 'expectNoRawTokenInInput ' + JSON.stringify(tokens));
      return;
    }
    case 'expectRequest': {
      await pollUntil(async () => {
        const needle = String(step.urlContains || '');
        const method = step.method ? String(step.method).toUpperCase() : null;
        return requests.some((req) => {
          if (needle && !req.url.includes(needle)) return false;
          if (method && req.method !== method) return false;
          if (step.bodyContains) {
            const body = String(req.postData || '');
            const needles = Array.isArray(step.bodyContains) ? step.bodyContains : [step.bodyContains];
            return needles.every((part) => body.includes(String(part)));
          }
          return true;
        });
      }, 'expectRequest ' + (step.urlContains || ''));
      return;
    }
    case 'screenshot': {
      const baseName = step.name
        ? slug(step.name)
        : String(index + 1).padStart(2, '0') + '-' + slug(step.action);
      let name = baseName + '.png';
      let suffix = 2;
      while (screenshots.some((shot) => shot.path === name)) {
        name = baseName + '-' + suffix + '.png';
        suffix += 1;
      }
      const path = join(outDir, name);
      if (step.testId || step.selector) await locatorFor(page, step).screenshot({ path });
      else await page.screenshot({ path, fullPage: step.fullPage !== false });
      screenshots.push({ name: step.name || baseName, path: relative(outDir, path), step: index + 1 });
      return;
    }
    default:
      throw new Error('Unknown action: ' + step.action);
  }
}

const startedAt = new Date().toISOString();
const runStart = Date.now();
const stepResults = [];
let failed = false;

try {
  browser = await browserType.launch({ headless: !headed });
} catch (error) {
  console.error('Could not launch ' + browserName + ': ' + error.message);
  console.error('Run: bunx playwright install ' + browserName);
  process.exit(2);
}

try {
  const context = await browser.newContext({
    viewport: scenario.viewport || { width: 1440, height: 900 },
    baseURL: baseUrl
  });
  page = await context.newPage();

  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (ignored(text, ignoreConsole)) return;
    if (consoleErrors.length < 50) consoleErrors.push(text);
  });
  page.on('pageerror', (error) => {
    if (pageErrors.length < 50) pageErrors.push(error.message);
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    if (ignored(url, ignoreRequest)) return;
    if (failedRequests.length < 50) {
      failedRequests.push({ url, error: request.failure() ? request.failure().errorText : 'request failed' });
    }
  });
  page.on('request', (request) => {
    if (requests.length >= 300) requests.shift();
    let postData = null;
    try { postData = request.postData(); } catch { postData = null; }
    requests.push({ method: request.method(), url: request.url(), postData });
  });
  page.on('response', (response) => {
    const status = response.status();
    if (status < 400) return;
    const url = response.url();
    if (ignored(url, ignoreRequest)) return;
    if (httpErrors.length < 50) httpErrors.push({ status, url });
  });

  for (let i = 0; i < scenario.steps.length; i += 1) {
    const step = scenario.steps[i];
    const stepStart = Date.now();
    try {
      await runStep(step, i);
      stepResults.push({
        index: i + 1,
        action: step.action,
        target: step.testId || step.selector || step.text || step.name || '',
        status: 'passed',
        durationMs: Date.now() - stepStart
      });
      console.log('[' + (i + 1) + '/' + scenario.steps.length + '] PASS ' + step.action + ' (' + (Date.now() - stepStart) + 'ms)');
    } catch (error) {
      const shotName = 'FAILED-' + String(i + 1).padStart(2, '0') + '-' + slug(step.action) + '.png';
      const shotPath = join(outDir, shotName);
      try { await page.screenshot({ path: shotPath, fullPage: true }); } catch { /* page may be closed */ }
      screenshots.push({ name: shotName, path: relative(outDir, shotPath), step: i + 1, failed: true });
      stepResults.push({
        index: i + 1,
        action: step.action,
        target: step.testId || step.selector || step.text || step.name || '',
        status: 'failed',
        durationMs: Date.now() - stepStart,
        error: error.message,
        screenshot: relative(outDir, shotPath)
      });
      failed = true;
      console.log('[' + (i + 1) + '/' + scenario.steps.length + '] FAIL ' + step.action + ': ' + error.message);
      if (!scenario.continueOnFailure) break;
    }
  }

  for (let i = stepResults.length; i < scenario.steps.length; i += 1) {
    stepResults.push({
      index: i + 1,
      action: scenario.steps[i].action,
      target: scenario.steps[i].testId || scenario.steps[i].selector || '',
      status: 'skipped',
      durationMs: 0
    });
  }

  const finalFailures = [];
  if (scenario.failOnConsoleErrors !== false && consoleErrors.length) {
    finalFailures.push(consoleErrors.length + ' console error(s)');
  }
  if (scenario.failOnPageErrors !== false && pageErrors.length) {
    finalFailures.push(pageErrors.length + ' page error(s)');
  }
  if (scenario.failOnFailedRequests === true && failedRequests.length) {
    finalFailures.push(failedRequests.length + ' failed request(s)');
  }
  if (scenario.failOnHttpErrors === true && httpErrors.length) {
    finalFailures.push(httpErrors.length + ' HTTP error response(s)');
  }
  if (finalFailures.length) {
    failed = true;
    const shotPath = join(outDir, 'FAILED-final.png');
    try { await page.screenshot({ path: shotPath, fullPage: true }); } catch { /* ignore */ }
    screenshots.push({ name: 'FAILED-final.png', path: relative(outDir, shotPath), failed: true });
  }

  const finishedAt = new Date().toISOString();
  const report = {
    name: scenario.name || 'browser-dom-qa',
    status: failed ? 'failed' : 'passed',
    baseUrl,
    browser: browserName,
    startedAt,
    finishedAt,
    durationMs: Date.now() - runStart,
    counts: {
      steps: scenario.steps.length,
      passed: stepResults.filter((s) => s.status === 'passed').length,
      failed: stepResults.filter((s) => s.status === 'failed').length,
      skipped: stepResults.filter((s) => s.status === 'skipped').length,
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      failedRequests: failedRequests.length,
      httpErrors: httpErrors.length
    },
    finalFailures,
    steps: stepResults,
    consoleErrors,
    pageErrors,
    failedRequests,
    httpErrors,
    requests,
    screenshots
  };

  await writeFile(join(outDir, 'results.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

  const md = [];
  md.push('# Browser DOM QA: ' + report.name);
  md.push('');
  md.push('- Status: **' + report.status.toUpperCase() + '**');
  md.push('- Base URL: ' + baseUrl);
  md.push('- Browser: ' + browserName);
  md.push('- Started: ' + startedAt);
  md.push('- Duration: ' + report.durationMs + ' ms');
  md.push('');
  md.push('## Steps');
  md.push('');
  md.push('| # | Action | Target | Status | ms | Detail |');
  md.push('|---|---|---|---|---|---|');
  for (const step of stepResults) {
    md.push('| ' + step.index + ' | ' + step.action + ' | ' + String(step.target).replace(/\|/g, '\\|') + ' | ' + step.status + ' | ' + step.durationMs + ' | ' + String(step.error || '').replace(/\|/g, '\\|') + ' |');
  }
  md.push('');
  md.push('## Final checks');
  md.push('');
  md.push('- Console errors: ' + consoleErrors.length);
  md.push('- Page errors: ' + pageErrors.length);
  md.push('- Failed requests: ' + failedRequests.length);
  md.push('- HTTP error responses: ' + httpErrors.length);
  if (finalFailures.length) md.push('- Failing checks: ' + finalFailures.join('; '));
  md.push('');
  md.push('## Screenshots');
  md.push('');
  for (const shot of screenshots) {
    md.push('- ' + (shot.failed ? '**FAILED** ' : '') + '[' + shot.path + '](' + shot.path + ')');
  }
  await writeFile(join(outDir, 'results.md'), md.join('\n') + '\n', 'utf8');

  console.log('');
  console.log('RESULT: ' + report.status.toUpperCase());
  console.log('Steps:  ' + report.counts.passed + ' passed, ' + report.counts.failed + ' failed, ' + report.counts.skipped + ' skipped');
  console.log('Console errors: ' + consoleErrors.length + ' | Page errors: ' + pageErrors.length);
  console.log('Artifacts: ' + outDir);
  if (finalFailures.length) console.log('Final failures: ' + finalFailures.join('; '));
  process.exitCode = failed ? 1 : 0;
} finally {
  if (browser) await browser.close();
}
