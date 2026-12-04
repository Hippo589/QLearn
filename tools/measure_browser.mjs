/**
 * Reproducible browser smoke measurement for the packaged scone simulation.
 *
 * npm run build
 * PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium node tools/measure_browser.mjs
 * QLEARN_SOFTWARE_RENDERER=0 uses the browser's normal graphics backend when
 * measuring a representative device. The actual renderer is always reported.
 *
 * Starts its own preview server. Captures no screenshots or video during timed
 * clips. The report describes this machine only; it does not certify school
 * hardware performance, visual acceptance or QLearn delivery.
 */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.QLEARN_MEASURE_PORT || 4273);
const baseURL = `http://127.0.0.1:${port}/qlearn-proof/`;
const output = resolve(process.env.QLEARN_MEASURE_OUTPUT || join(project, '..', 'verification', 'browser-performance.json'));
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const forceSoftwareRenderer = process.env.QLEARN_SOFTWARE_RENDERER !== '0';
const launchArguments = ['--no-sandbox', ...(forceSoftwareRenderer
  ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])];
const actions = ['Add flour', 'Add cream', 'Add lemonade', 'Mix', 'Transfer dough',
  'Knead once', 'Knead once', 'Knead once', 'Shape dough', 'Cut rounds', 'Bake batch', 'Record trial'];

async function packageManifest(directory) {
  const records = [];
  async function visit(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) {
        const bytes = await readFile(path);
        records.push({ path: relative(directory, path).replaceAll('\\', '/'), bytes: bytes.length,
          sha256: createHash('sha256').update(bytes).digest('hex') });
      }
    }
  }
  await visit(directory);
  records.sort((a, b) => a.path.localeCompare(b.path));
  return { totalBytes: records.reduce((total, item) => total + item.bytes, 0), files: records,
    sha256: createHash('sha256').update(JSON.stringify(records)).digest('hex') };
}

function frameSummary(intervals) {
  const sorted = intervals.filter((value) => Number.isFinite(value) && value > 0).sort((a, b) => a - b);
  if (!sorted.length) return { samples: 0 };
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
  return {
    samples: sorted.length,
    meanMs: Number(mean.toFixed(2)),
    medianMs: Number(sorted[Math.floor(sorted.length / 2)].toFixed(2)),
    p95Ms: Number(sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)].toFixed(2)),
    maxMs: Number(sorted.at(-1).toFixed(2)),
    estimatedFramesPerSecond: Number((1000 / mean).toFixed(2)),
    intervalsOver33_3ms: sorted.filter((value) => value > 1000 / 30).length,
  };
}

const report = {
  measuredAt: new Date().toISOString(),
  purpose: 'Packaged-build development smoke measurement; not representative-device or QLearn acceptance.',
  methodology: {
    viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1,
    motion: 'normal', treatmentKneads: 3, sound: 'off',
    coldLoad: 'Fresh browser context with request routing (HTTP cache disabled); local HTTP server. No network throttling.',
    frameTiming: 'requestAnimationFrame timestamps collected only while each action runs; the gap from click to first callback is excluded from interval FPS. Click-to-completion and renderer meanFrameMs retain startup-delay context. kitchen:metrics supplies renderer triangle and draw-call maxima. No screenshots or video during measured clips.',
    renderer: forceSoftwareRenderer
      ? 'ANGLE SwiftShader explicitly selected. Timings measure software rendering on this development host.'
      : 'Browser default graphics backend requested. See environment.webgl for the renderer actually used; hardware acceleration is not assumed.',
    byteMeasurement: 'Playwright request.sizes response body bytes; header bytes reported separately. Package manifest includes every file in dist.',
    acceptance: 'No production pass/fail thresholds are inferred from this development host.',
  },
  environment: {
    platform: os.platform(), arch: os.arch(), node: process.version,
    cpuModel: os.cpus()[0]?.model || 'unknown',
    reportedLogicalCPUs: os.cpus().length, availableParallelism: os.availableParallelism(),
    reportedMemoryBytes: os.totalmem(), launchArguments,
  },
  package: await packageManifest(join(project, 'dist')),
  externalRequests: [], pageErrors: [], failedRequests: [], requests: [], actions: [],
};

let browser;
let server;
let serverOutput = '';
let succeeded = false;
try {
  server = spawn(process.execPath, [join(project, 'node_modules/vite/bin/vite.js'), 'preview',
    '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--base', '/qlearn-proof/'],
  { cwd: project, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', (data) => { serverOutput = (serverOutput + data).slice(-4000); });
  server.stderr.on('data', (data) => { serverOutput = (serverOutput + data).slice(-4000); });
  let serving = false;
  const serverDeadline = Date.now() + 20000;
  while (Date.now() < serverDeadline) {
    if (server.exitCode !== null) throw new Error(`Preview exited: ${serverOutput}`);
    try {
      if (!serverOutput.includes(`:${port}/`)) {
        await new Promise((resolveWait) => setTimeout(resolveWait, 100));
        continue;
      }
      const response = await fetch(baseURL);
      if (response.ok) { serving = true; break; }
    } catch { /* The child server is still starting. */ }
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  if (!serving) throw new Error(`Preview was not ready: ${serverOutput}`);

  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}), args: launchArguments });
  report.environment.browser = browser.version();
  const context = await browser.newContext({ viewport: report.methodology.viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const sizeTasks = [];
  page.on('pageerror', (error) => report.pageErrors.push(error.message));
  page.on('requestfailed', (request) => report.failedRequests.push({
    path: new URL(request.url()).pathname, reason: request.failure()?.errorText || 'unknown',
  }));
  page.on('requestfinished', (request) => {
    sizeTasks.push((async () => {
      const sizes = await request.sizes();
      report.requests.push({ path: new URL(request.url()).pathname, method: request.method(), ...sizes });
    })());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' && url.port === String(port)) return route.continue();
    report.externalRequests.push(url.href);
    return route.abort();
  });
  await page.addInitScript(() => {
    window.measurement = { readyAt: null, events: [], active: null };
    const state = window.measurement;
    new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.target.id === 'scene' && change.target.dataset.state === 'ready' && state.readyAt === null) {
          state.readyAt = performance.now();
        }
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-state'] });
    document.addEventListener('click', (event) => {
      const button = event.target.closest?.('#advance');
      if (!button || button.disabled || state.active) return;
      const active = { action: button.getAttribute('aria-label') || button.textContent,
        clickAt: performance.now(), lastAt: null, intervals: [], frame: null };
      state.active = active;
      function sample(now) {
        if (state.active !== active) return;
        if (active.lastAt !== null) active.intervals.push(now - active.lastAt);
        active.lastAt = now;
        active.frame = requestAnimationFrame(sample);
      }
      active.frame = requestAnimationFrame(sample);
    }, true);
    document.addEventListener('kitchen:metrics', (event) => {
      const active = state.active;
      if (active) cancelAnimationFrame(active.frame);
      state.events.push({ action: active?.action || 'unknown',
        clickToCompletionMs: active ? performance.now() - active.clickAt : null,
        intervals: active?.intervals || [], ...event.detail });
      state.active = null;
    });
  });
  const navigationStart = performance.now();
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#scene')?.dataset.state === 'ready', undefined, { timeout: 20000 });
  report.load = {
    browserReadyMs: await page.evaluate(() => window.measurement.readyAt),
    harnessReadyMs: Math.round(performance.now() - navigationStart),
    navigation: await page.evaluate(() => {
      const entry = performance.getEntriesByType('navigation')[0];
      return { domContentLoadedMs: entry.domContentLoadedEventEnd, loadEventMs: entry.loadEventEnd,
        responseEndMs: entry.responseEnd, transferSize: entry.transferSize };
    }),
  };
  report.environment.webgl = await page.locator('canvas').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2');
    if (!gl) return { available: false };
    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    return { available: true, version: gl.getParameter(gl.VERSION),
      renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR) };
  });
  report.environment.canvas = await page.locator('canvas').evaluate((canvas) => ({
    displayedWidth: canvas.clientWidth, displayedHeight: canvas.clientHeight,
    settledBufferWidth: canvas.width, settledBufferHeight: canvas.height,
  }));
  await page.getByLabel('Predict the crumb texture').selectOption('Tender');
  for (const [index, action] of actions.entries()) {
    await page.getByRole('button', { name: action, exact: true }).click();
    await page.waitForFunction((count) => window.measurement.events.length >= count
      && !document.getElementById('advance').disabled, index + 1, { timeout: 20000 });
    if (await page.locator('#scene').getAttribute('data-state') !== 'ready') throw new Error(`Graphics became unavailable during ${action}`);
  }
  const events = await page.evaluate(() => window.measurement.events);
  report.actions = events.map(({ intervals, ...event }) => ({ ...event, frameTiming: frameSummary(intervals), frameIntervalsMs: intervals.map((ms) => Number(ms.toFixed(3))) }));
  const allIntervals = events.flatMap((event) => event.intervals);
  const sizeResults = await Promise.allSettled(sizeTasks);
  report.sizeReadErrors = sizeResults.filter((result) => result.status === 'rejected').map((result) => String(result.reason));
  report.summary = {
    actionsCompleted: events.length,
    trialRows: await page.locator('#results tr').count(),
    maxTriangles: Math.max(...events.map((event) => event.maxTriangles)),
    maxDrawCalls: Math.max(...events.map((event) => event.maxDrawCalls)),
    frameTiming: frameSummary(allIntervals),
    responseBodyBytes: report.requests.reduce((sum, item) => sum + item.responseBodySize, 0),
    responseHeaderBytes: report.requests.reduce((sum, item) => sum + item.responseHeadersSize, 0),
    requestCount: report.requests.length,
  };
  const packageAfterRun = await packageManifest(join(project, 'dist'));
  report.packageAfterRunSha256 = packageAfterRun.sha256;
  report.packageStableDuringRun = report.package.sha256 === packageAfterRun.sha256;
  succeeded = report.packageStableDuringRun && events.length === actions.length && report.summary.trialRows === 1
    && report.pageErrors.length === 0 && report.externalRequests.length === 0
    && report.failedRequests.length === 0 && report.sizeReadErrors.length === 0;
  report.smokeRunCompletedWithoutErrors = succeeded;
} catch (error) {
  report.smokeRunCompletedWithoutErrors = false;
  report.error = error.stack || String(error);
} finally {
  await browser?.close();
  server?.kill('SIGTERM');
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
}

console.log(JSON.stringify({ report: output, smokeRunCompletedWithoutErrors: report.smokeRunCompletedWithoutErrors,
  browserReadyMs: report.load?.browserReadyMs, packageBytes: report.package.totalBytes,
  summary: report.summary, error: report.error }, null, 2));
if (!succeeded) process.exitCode = 1;
