import { expect, test } from '@playwright/test';

const pageErrors = new WeakMap();
const captureCounts = new WeakMap();
test.beforeEach(async ({ page }) => {
  const errors = [];
  pageErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
});
test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page), 'No browser exception from the refinement').toEqual([]);
});

async function ready(page) {
  await page.goto('./');
  await expect(page.locator('#scene')).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('canvas')).toBeVisible();
}

async function prepareKneading(page) {
  await page.getByLabel('Predict the crumb texture').selectOption('Tender');
  for (const action of ['Add flour', 'Add cream', 'Add lemonade', 'Mix', 'Transfer dough']) {
    await page.getByRole('button', { name: action, exact: true }).click();
  }
  await expect(page.getByRole('button', { name: 'Knead once', exact: true })).toBeEnabled();
}

async function finishThreeKneadBatch(page, record = true) {
  await prepareKneading(page);
  for (const action of ['Knead once', 'Knead once', 'Knead once', 'Shape dough', 'Cut rounds', 'Bake batch']) {
    await page.getByRole('button', { name: action, exact: true }).click();
  }
  await expect(page.getByRole('button', { name: 'Record trial', exact: true })).toBeEnabled();
  if (record) await page.getByRole('button', { name: 'Record trial', exact: true }).click();
}

async function revealTreatment(page, kneads, prediction, reason) {
  await page.getByRole('radio', { name: String(kneads), exact: true }).check();
  await page.getByLabel('Predict the crumb texture').selectOption(prediction);
  await page.locator('#prediction-reason').fill(reason);
  await page.getByRole('button', { name: 'Reveal model outcome', exact: true }).click();
  await expect(page.locator('#comparison-cards article[data-kneads="' + kneads + '"]'))
    .toHaveAttribute('data-recorded', 'true');
}

async function openPracticalNotes(page, kneads) {
  const note = page.locator('#practical-evidence-' + kneads);
  if (!await note.isVisible()) {
    await page.locator('#comparison-cards article[data-kneads="' + kneads + '"] details')
      .filter({ has: note }).locator('summary').click();
  }
  return note;
}

async function investigationSnapshot(page) {
  return page.evaluate(() => ({
    title: document.getElementById('step-title').textContent,
    detail: document.getElementById('step-detail').textContent,
    stage: document.getElementById('stage-progress').value,
    action: document.getElementById('advance').getAttribute('aria-label')
      || document.getElementById('advance').textContent.trim(),
    rows: [...document.querySelectorAll('#results tr')].map((row) => row.textContent),
    recorded: [...document.querySelectorAll('#comparison-cards article[data-recorded="true"]')]
      .map((card) => card.dataset.kneads),
    notes: [...document.querySelectorAll('#comparison-cards textarea')].map((field) => field.value),
  }));
}

async function captureCanvas(page, path) {
  const evidence = await page.locator('canvas').evaluate((canvas) => {
    // Unlike locator screenshots, this does not wait on requestAnimationFrame:
    // the playback test intentionally freezes that clock. Bring the entire
    // canvas into the viewport and complete queued WebGL drawing explicitly.
    canvas.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    canvas.getContext('webgl2')?.finish();
    return {
      scrollX: window.scrollX, scrollY: window.scrollY,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      drawingBuffer: { width: canvas.width, height: canvas.height },
      inspectionView: document.querySelector('[data-inspection][aria-pressed="true"]')?.dataset.inspection,
    };
  });
  const clip = await page.locator('canvas').boundingBox();
  expect(clip).not.toBeNull();
  expect(clip.x, 'Capture the complete canvas, not a viewport intersection').toBeGreaterThanOrEqual(0);
  expect(clip.y).toBeGreaterThanOrEqual(0);
  expect(clip.x + clip.width).toBeLessThanOrEqual(evidence.viewport.width);
  expect(clip.y + clip.height).toBeLessThanOrEqual(evidence.viewport.height);
  const number = (captureCounts.get(page) || 0) + 1;
  captureCounts.set(page, number);
  await test.info().attach('canvas-capture-' + number + '-bounds', {
    body: JSON.stringify({ ...evidence, clip }), contentType: 'application/json',
  });
  // Exact comparison checks state consistency, not a visual-quality score.
  return page.screenshot({ type: 'png', clip, ...(path ? { path } : {}) });
}

test('pause, resume and half-speed replay preserve the completed knead and food state', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await ready(page);
  const pause = page.locator('#pause-action');
  const replay = page.locator('#replay-action');
  const speed = page.locator('#playback-speed');
  await expect(pause).toBeDisabled();
  await expect(replay).toBeDisabled();
  await prepareKneading(page);
  await page.getByLabel('Reduce motion', { exact: true }).uncheck();
  await speed.selectOption('0.5');
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.getByRole('button', { name: 'Knead once', exact: true }).click();
  await page.clock.fastForward(400);
  const movingProgress = await page.locator('#action-progress').evaluate((element) => element.value);
  expect(movingProgress).toBeGreaterThan(0);
  expect(movingProgress).toBeLessThan(1);
  // The browser's own print dialog must freeze a moving action and restore it.
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(pause).toHaveText('Resume animation');
  await page.clock.fastForward(1200);
  expect(await page.locator('#action-progress').evaluate((element) => element.value)).toBe(movingProgress);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(pause).toHaveText('Pause animation');
  await page.clock.fastForward(200);
  expect(await page.locator('#action-progress').evaluate((element) => element.value)).toBeGreaterThan(movingProgress);
  await pause.press('Enter');
  await expect(pause).toHaveText('Resume animation');
  await expect(page.locator('#advance')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reset investigation' })).toBeDisabled();
  await expect(replay).toBeDisabled();
  const pausedFrame = await captureCanvas(page, info.outputPath('paused-knead.png'));
  const pausedProgress = await page.locator('#action-progress').evaluate((element) => element.value);
  await page.clock.fastForward(2000);
  expect(await page.locator('#action-progress').evaluate((element) => element.value)).toBe(pausedProgress);
  expect((await captureCanvas(page)).equals(pausedFrame), 'Paused time must not move the food').toBe(true);
  // A print dialog must not resume a pause that the learner chose themselves.
  await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeprint'));
    window.dispatchEvent(new Event('afterprint'));
  });
  await expect(pause).toHaveText('Resume animation');
  await page.clock.fastForward(1000);
  expect(await page.locator('#action-progress').evaluate((element) => element.value)).toBe(pausedProgress);
  await pause.press('Enter');
  await page.clock.fastForward(20000);
  await expect(page.locator('#advance')).toBeEnabled();
  await expect(page.locator('#step-detail')).toContainText('1 of 3 kneads completed.');
  await expect(pause).toBeDisabled();
  await expect(replay).toBeEnabled();
  const completedState = await investigationSnapshot(page);
  const completedFrame = await captureCanvas(page, info.outputPath('completed-knead.png'));

  await speed.selectOption('1');
  await replay.click();
  await page.clock.fastForward(400);
  const normalProgress = await page.locator('#action-progress').evaluate((element) => element.value);
  expect(normalProgress).toBeGreaterThan(0);
  expect(normalProgress).toBeLessThan(1);
  await expect(page.locator('#advance')).toBeDisabled();
  expect(await investigationSnapshot(page)).toEqual(completedState);
  await page.clock.fastForward(20000);
  await expect(replay).toBeEnabled();
  expect(await investigationSnapshot(page)).toEqual(completedState);
  expect((await captureCanvas(page)).equals(completedFrame), 'Replay must restore the same settled food').toBe(true);

  await speed.selectOption('0.5');
  await replay.click();
  await page.clock.fastForward(400);
  const slowProgress = await page.locator('#action-progress').evaluate((element) => element.value);
  expect(slowProgress).toBeGreaterThan(0);
  expect(slowProgress).toBeLessThan(normalProgress);
  expect(slowProgress).toBeCloseTo(normalProgress / 2, 2);
  await page.clock.fastForward(20000);
  await expect(replay).toBeEnabled();
  expect(await investigationSnapshot(page)).toEqual(completedState);
  expect((await captureCanvas(page)).equals(completedFrame)).toBe(true);
  await expect(page.locator('#results tr')).toHaveCount(0);
});

test('WebGL loss during replay retains the notebook and reports a stopped replay', async ({ page }) => {
  await ready(page);
  await revealTreatment(page, 3, 'Tender', 'Gentle working may keep the scone tender.');
  await page.locator('#model-observation-3').fill('Replaying an action is another view of the same model batch.');
  await prepareKneading(page);
  await page.getByRole('button', { name: 'Knead once', exact: true }).click();
  await expect(page.locator('#step-detail')).toContainText('1 of 3 kneads completed.');
  const state = await investigationSnapshot(page);
  await page.getByLabel('Reduce motion', { exact: true }).uncheck();
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.locator('#replay-action').click();
  await page.clock.fastForward(400);
  await expect(page.locator('#advance')).toBeDisabled();
  await page.locator('canvas').evaluate((canvas) => canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await expect(page.locator('#scene')).toHaveAttribute('data-state', 'unavailable');
  await expect(page.locator('#announcement')).toContainText('Replay stopped.');
  await expect(page.locator('#announcement')).not.toContainText('Replay finished.');
  await expect(page.locator('#pause-action')).toBeDisabled();
  await expect(page.locator('#replay-action')).toBeDisabled();
  expect(await investigationSnapshot(page)).toEqual(state);
  await expect(page.locator('#results tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Knead once', exact: true }).click();
  await expect(page.locator('#step-detail')).toContainText('2 of 3 kneads completed.');
  await expect(page.locator('#model-observation-3')).toHaveValue('Replaying an action is another view of the same model batch.');
});

test('three treatment cards retain reasons and separate notes across repeats and the next trial', async ({ page }) => {
  await ready(page);
  const cards = page.locator('#comparison-cards article');
  await expect(cards).toHaveCount(3);
  for (const kneads of [3, 10, 20]) await expect(page.locator('#model-observation-' + kneads)).toBeDisabled();
  await expect(page.locator('#comparison-cards article[data-recorded="true"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Explore 20 kneads', exact: true }).click();
  await expect(page.getByRole('radio', { name: '20', exact: true })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Reveal model outcome', exact: true })).toBeDisabled();
  for (const [kneads, prediction, reason] of [
    [20, 'Tougher', 'More working may develop a stronger gluten network.'],
    [3, 'Tender', 'Gentle working may keep the scone tender.'],
    [10, 'Moderately firm', 'This treatment works the dough more than three kneads.'],
  ]) {
    await revealTreatment(page, kneads, prediction, reason);
    await expect(page.locator('#comparison-prediction-' + kneads)).toContainText(prediction);
    await expect(page.locator('#comparison-reason-' + kneads)).toContainText(reason);
    const modelNote = page.locator('#model-observation-' + kneads);
    await expect(modelNote).toBeEnabled();
    await expect(modelNote).toHaveValue('');
    await modelNote.fill('Model note for ' + kneads + ': I watched the dough being worked.');
    const practicalNote = await openPracticalNotes(page, kneads);
    await expect(practicalNote).toHaveValue('');
    await practicalNote.fill('Practical note for ' + kneads + ': evidence entered after the kitchen lesson.');
  }
  await expect(page.locator('#results tr')).toHaveCount(3);
  await expect(cards).toHaveCount(3);
  expect(await cards.evaluateAll((elements) => elements.map((element) => element.dataset.kneads)))
    .toEqual(['3', '10', '20']);
  await page.locator('#investigation-explanation').fill('The model suggests a pattern; the practical observations test it.');
  await revealTreatment(page, 3, 'Moderately firm', 'A revised prediction for the same treatment.');
  await expect(page.locator('#comparison-cards article[data-recorded="true"]')).toHaveCount(3);
  await expect(page.locator('#comparison-prediction-3')).toContainText('Moderately firm');
  await expect(page.locator('#comparison-reason-3')).toContainText('A revised prediction');
  await expect(page.locator('#model-observation-3')).toHaveValue('Model note for 3: I watched the dough being worked.');
  await expect(page.locator('#practical-evidence-3')).toHaveValue('Practical note for 3: evidence entered after the kitchen lesson.');
  await finishThreeKneadBatch(page);
  await page.getByRole('button', { name: 'Start next trial', exact: true }).click();
  await expect(page.locator('#results tr')).toHaveCount(3);
  await expect(page.locator('#prediction-reason')).toHaveValue('');
  for (const kneads of [3, 10, 20]) {
    await expect(page.locator('#model-observation-' + kneads)).toHaveValue('Model note for ' + kneads + ': I watched the dough being worked.');
    await expect(page.locator('#practical-evidence-' + kneads)).toHaveValue('Practical note for ' + kneads + ': evidence entered after the kitchen lesson.');
  }
  await expect(page.locator('#investigation-explanation')).toHaveValue('The model suggests a pattern; the practical observations test it.');
  await page.getByRole('button', { name: 'Reset investigation' }).click();
  await expect(cards).toHaveCount(3);
  await expect(page.locator('#comparison-cards article[data-recorded="true"]')).toHaveCount(0);
  await expect(page.locator('#results tr')).toHaveCount(0);
  for (const kneads of [3, 10, 20]) {
    await expect(page.locator('#model-observation-' + kneads)).toHaveValue('');
    await expect(page.locator('#practical-evidence-' + kneads)).toHaveValue('');
  }
  await expect(page.locator('#investigation-explanation')).toHaveValue('');
});

test('notebook printing keeps model notes separate and leaves the practical sheet blank', async ({ page }, info) => {
  await page.addInitScript(() => {
    window.printRequests = 0;
    window.print = () => { window.printRequests++; };
  });
  await ready(page);
  const reason = 'I predict tenderness because this treatment uses gentle working.';
  const modelNote = 'In the model I saw a gentle press and fold.';
  // Synthetic learner entry for a separation/printing check; not a model output
  // or actual classroom measurement. Label it as test input if sharing captures.
  const actualEvidence = 'In the practical our sample measured 38 mm; we used the same ruler.';
  await revealTreatment(page, 3, 'Tender', reason);
  await page.locator('#model-observation-3').fill(modelNote);
  await (await openPracticalNotes(page, 3)).fill(actualEvidence);
  await page.locator('#investigation-explanation').fill('A model expectation is different from a measurement made in class.');
  await page.locator('#print-notebook').click();
  expect(await page.evaluate(() => window.printRequests)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  const notebook = page.locator('#notebook-print');
  await expect(notebook).toBeVisible();
  await expect(notebook).toContainText(reason);
  await expect(notebook).toContainText(modelNote);
  await expect(notebook).toContainText(actualEvidence);
  await expect(notebook).toContainText(/model observation/i);
  await expect(notebook).toContainText(/actual practical evidence/i);
  const printedTreatment = notebook.locator('section[data-kneads="3"]');
  const printedModel = printedTreatment.getByRole('heading', { name: 'Model observation', exact: true }).locator('..');
  const printedActual = printedTreatment.getByRole('heading', { name: 'Actual practical evidence', exact: true }).locator('..');
  await expect(printedModel).toContainText(modelNote);
  await expect(printedModel).not.toContainText(actualEvidence);
  await expect(printedActual).toContainText(actualEvidence);
  await expect(printedActual).not.toContainText(modelNote);
  await expect(page.locator('#observations')).toBeHidden();
  await page.screenshot({ path: info.outputPath('investigation-notebook-print.png'), fullPage: true });
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.getByRole('button', { name: 'Print preparation guide', exact: true }).click();
  expect(await page.evaluate(() => window.printRequests)).toBe(2);
  await page.emulateMedia({ media: 'print' });
  await expect(notebook).toBeHidden();
  await expect(page.locator('#observations')).toBeVisible();
  await expect(page.locator('#observations tbody tr')).toHaveCount(3);
  await expect(page.locator('#observations tbody td:not(:first-child)')).toHaveText(Array(15).fill(''));
  await expect(page.locator('#prepare')).not.toContainText(actualEvidence);
  await page.screenshot({ path: info.outputPath('unchanged-blank-practical-sheet.png'), fullPage: true });
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.getByRole('button', { name: 'Reset investigation' }).click();
  await expect(notebook).toBeEmpty();
  await page.locator('#print-notebook').click();
  await expect(notebook).not.toContainText(actualEvidence);
  await expect(notebook).not.toContainText(modelNote);
});

test('inspection presets change the view without changing the batch or recording another trial', async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await ready(page);
  await expect(page.locator('#inspection-controls')).toBeHidden();
  await finishThreeKneadBatch(page, false);
  await expect(page.locator('#inspection-controls')).toBeVisible();
  const state = await investigationSnapshot(page);
  const inspect = (view) => page.locator('#inspection-controls [data-inspection="' + view + '"]');
  await inspect('front').click();
  await expect(inspect('front')).toHaveAttribute('aria-pressed', 'true');
  const front = await captureCanvas(page, info.outputPath('inspection-front.png'));
  await inspect('left').click();
  await expect(inspect('left')).toHaveAttribute('aria-pressed', 'true');
  const left = await captureCanvas(page, info.outputPath('inspection-left.png'));
  expect(left.equals(front), 'Left inspection should reveal a different view').toBe(false);
  expect(await investigationSnapshot(page)).toEqual(state);
  await inspect('right').click();
  const right = await captureCanvas(page, info.outputPath('inspection-right.png'));
  expect(right.equals(front)).toBe(false);
  expect(right.equals(left)).toBe(false);
  expect(await investigationSnapshot(page)).toEqual(state);
  await inspect('front').click();
  const returnedFront = await captureCanvas(page, info.outputPath('inspection-front-returned.png'));
  expect(returnedFront.equals(front), 'Returning to Front should restore the same view').toBe(true);
  await expect(page.locator('#results tr')).toHaveCount(0);
  await page.getByRole('button', { name: 'Record trial', exact: true }).click();
  await expect(page.locator('#results tr')).toHaveCount(1);
  await inspect('left').click();
  await expect(page.locator('#results tr')).toHaveCount(1);
});

test.describe('narrow touch refinement controls', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
  test('comparison notes and inspection controls fit a narrow touch screen', async ({ page }) => {
    await ready(page);
    await revealTreatment(page, 3, 'Tender', 'A short prediction reason on a narrow screen.');
    await page.locator('#model-observation-3').fill('A model observation entered on a touch device.');
    await (await openPracticalNotes(page, 3)).fill('A separate practical observation.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await finishThreeKneadBatch(page, false);
    for (const view of ['front', 'left', 'right']) {
      const control = page.locator('#inspection-controls [data-inspection="' + view + '"]');
      await control.tap();
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      const bounds = await control.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
    }
    await expect(page.getByRole('button', { name: 'Record trial', exact: true })).toBeEnabled();
    await expect(page.locator('#model-observation-3')).toHaveValue('A model observation entered on a touch device.');
    await expect(page.locator('#practical-evidence-3')).toHaveValue('A separate practical observation.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
