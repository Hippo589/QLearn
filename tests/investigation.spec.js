import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

test('runs all treatments with explicit kneads and resets the comparison', async ({ page }) => {
  await page.goto('./');
  for (const count of [3, 10, 20]) {
    await page.getByRole('radio', { name: String(count), exact: true }).check();
    await expect(page.getByRole('button', { name: 'Add flour' })).toBeDisabled();
    await page.getByLabel('Predict the crumb texture').selectOption('Tender');
    for (const name of ['Add flour', 'Add cream', 'Add lemonade', 'Mix', 'Transfer dough']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    await expect(page.getByRole('radio').first()).toBeDisabled();
    for (let index = 0; index < count; index++) {
      await expect(page.getByText(index + ' of ' + count + ' kneads completed.', { exact: false }).first()).toBeVisible();
      await page.getByRole('button', { name: 'Knead once' }).click();
    }
    for (const name of ['Shape dough', 'Cut rounds', 'Bake batch', 'Record trial']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    await expect(page.locator('#results tr').filter({ hasText: count + ' kneads' })).toContainText('Tender');
    await page.getByRole('button', { name: 'Start next trial' }).click();
  }
  await expect(page.locator('#results tr')).toHaveCount(3);
  await page.getByRole('button', { name: 'Reset investigation' }).click();
  await expect(page.locator('#results tr')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add flour' })).toBeVisible();
});

test('renders every cooking stage with the internet blocked', async ({ page }, info) => {
  const externalRequests = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', async (route) => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') {
      await route.continue();
    } else {
      externalRequests.push(route.request().url());
      await route.abort();
    }
  });
  await page.goto('./');
  await expect(page.locator('canvas')).toBeVisible();
  const canvas = page.locator('canvas');
  let previous = await canvas.screenshot({ path: info.outputPath('bowl.png') });
  await page.getByLabel('Predict the crumb texture').selectOption('Tender');
  await page.getByRole('button', { name: 'Add flour' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
  for (const [action, screenshot] of [
    ['Add cream', 'cream'], ['Add lemonade', 'lemonade'], ['Mix', 'mixed'],
    ['Transfer dough', 'transfer'], ['Knead once', null], ['Knead once', null],
    ['Knead once', null], ['Shape dough', 'shaped'], ['Cut rounds', 'rounds'],
    ['Bake batch', 'crumb'],
  ]) {
    await page.getByRole('button', { name: action, exact: true }).click();
    if (!screenshot) continue;
    const frame = await canvas.screenshot({ path: info.outputPath(screenshot + '.png') });
    expect(frame.equals(previous), screenshot + ' should change the bench').toBe(false);
    previous = frame;
  }
  await page.getByRole('button', { name: 'Reset investigation' }).click();
  await expect(page.getByRole('heading', { name: 'Prepare the bowl' })).toBeVisible();
  expect(externalRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('the controls work at mobile width when WebGL is unavailable', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
        return kind.startsWith('webgl') ? null : getContext.call(this, kind, ...options);
      };
    });
    await page.goto(baseURL);
    await expect(page.getByText('3D is unavailable.', { exact: false })).toBeVisible();
    await page.getByLabel('Predict the crumb texture').selectOption('Tender');
    await page.getByRole('button', { name: 'Add flour' }).tap();
    await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally {
    await page.close();
  }
});

test('animates a full batch and prevents overlapping actions', async ({ page }, info) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await canvas.evaluate((element) => {
    const stream = element.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks = [];
    recorder.addEventListener('dataavailable', (event) => chunks.push(event.data));
    window.cookingRecording = () => new Promise((resolve) => {
      recorder.addEventListener('stop', async () => {
        stream.getTracks().forEach((track) => track.stop());
        resolve([...new Uint8Array(await new Blob(chunks).arrayBuffer())]);
      }, { once: true });
      recorder.stop();
    });
    recorder.start();
  });
  await page.getByLabel('Predict the crumb texture').selectOption('Tender');
  const advance = page.getByRole('button', { name: 'Add flour' });
  // Inspect the lock in the same browser task as input. Recording/trace capture
  // can delay the next automation command until after a short clip has ended.
  const lock = await advance.evaluate((button) => {
    button.click();
    return { action: button.disabled, reset: document.querySelector('#reset').disabled };
  });
  expect(lock).toEqual({ action: true, reset: true });
  // Sample after grains are falling from the measuring cup.
  await page.waitForFunction(() => document.querySelector('#action-progress').value >= 0.42);
  await canvas.screenshot({ path: info.outputPath('flour-in-motion.png') });
  await expect(page.getByRole('button', { name: 'Add cream' })).toBeEnabled();
  await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
  for (const [action, next, frame, fraction] of [
    ['Add cream', 'Add lemonade', 'cream-in-motion', 0.45],
    ['Add lemonade', 'Mix', 'lemonade-in-motion', 0.46],
    ['Mix', 'Transfer dough', 'mix-in-motion', 0.46],
    ['Transfer dough', 'Knead once', 'transfer-in-motion', 0.48],
    ['Knead once', 'Knead once', 'press-in-motion', 0.36],
    ['Knead once', 'Knead once'],
    ['Knead once', 'Shape dough'],
    ['Shape dough', 'Cut rounds', 'shaping-in-motion', 0.42],
    ['Cut rounds', 'Bake batch', 'cutting-in-motion', 0.49],
    ['Bake batch', 'Record trial', 'oven-in-motion', 0.50],
  ]) {
    const button = page.getByRole('button', { name: action, exact: true });
    expect(await button.evaluate((element) => {
      element.click();
      return element.disabled;
    })).toBe(true);
    if (frame) {
      // Sample the clip for visual review. Functional assertions do not depend on frame timing.
      await page.waitForFunction((value) => document.querySelector('#action-progress').value >= value, fraction);
      await canvas.screenshot({ path: info.outputPath(frame + '.png') });
    }
    await expect(page.getByRole('button', { name: next, exact: true })).toBeEnabled();
  }
  const recording = await page.evaluate(() => window.cookingRecording());
  expect(recording.length).toBeGreaterThan(1024);
  await writeFile(info.outputPath('full-batch.webm'), Buffer.from(recording));
});

test('checks practical variables, controls, print and the seven mystery decisions', async ({ page }, info) => {
  await page.addInitScript(() => { window.print = () => { window.guidePrinted = true; }; });
  await page.goto('./');
  const quickCheck = page.locator('#quick-check');
  await quickCheck.getByRole('button', { name: 'Starch forms gluten.' }).click();
  await expect(quickCheck.getByRole('status')).toContainText('Try again.');
  await quickCheck.getByRole('button', { name: 'Hydration and working can develop gluten.' }).click();
  await expect(quickCheck.getByRole('status')).toContainText('Correct.');

  const variables = page.locator('#variable-checks fieldset');
  for (const [index, role] of ['Independent', 'Dependent', 'Dependent', 'Controlled', 'Controlled'].entries()) {
    await variables.nth(index).getByRole('button', { name: role, exact: true }).click();
    await expect(variables.nth(index).getByRole('status')).toContainText('Correct.');
  }
  const controls = page.locator('#control-check');
  await controls.getByRole('button').click();
  await expect(controls.getByRole('status')).toContainText('at least five');
  for (const choice of (await controls.getByRole('checkbox').all()).slice(0, 5)) await choice.check();
  await controls.getByRole('button').click();
  await expect(controls.getByRole('status')).toContainText('fair comparison');
  await controls.getByRole('checkbox').last().check();
  await controls.getByRole('button').click();
  await expect(controls.getByRole('status')).toContainText('at least five');
  await page.getByRole('button', { name: 'Print preparation guide' }).click();
  expect(await page.evaluate(() => window.guidePrinted)).toBe(true);
  await expect(page.locator('#observations tbody tr')).toHaveCount(3);
  await expect(page.locator('#observations tbody td:not(:first-child)')).toHaveText(Array(15).fill(''));
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#observations')).toBeVisible();
  await expect(page.locator('#learn')).toBeHidden();
  await page.screenshot({ path: info.outputPath('preparation-print.png') });
  await page.emulateMedia({ media: 'screen' });

  const stages = page.locator('#case-stage fieldset');
  await stages.first().getByRole('button').nth(1).click();
  await expect(stages).toHaveCount(1);
  for (const [stage, answer] of [0, 1, 0, 1, 1, 0, 1].entries()) {
    if (stage === 3) {
      await expect(page.locator('[data-evidence-stage="3"]')).toContainText('(42 + 44 + 43) ÷ 3 = 43 mm');
      await expect(page.locator('[data-evidence-stage="3"]')).toContainText('single reading');
    }
    if (stage === 5) {
      await expect(page.locator('[data-evidence-stage="5"] tbody tr')).toHaveCount(3);
      await expect(page.locator('[data-evidence-stage="5"]')).toContainText('invented observations');
    }
    await stages.nth(stage).getByRole('button').nth(answer).click();
  }
  await expect(page.locator('#case-progress')).toContainText('Case complete');
  await page.getByRole('button', { name: 'Restart mystery' }).click();
  await expect(stages).toHaveCount(1);
  await expect(page.locator('#case-progress')).toContainText('1 of 7');
});

test('gates model reveal and replaces repeated treatments in sorted order', async ({ page }, info) => {
  await page.goto('./');
  const reveal = page.getByRole('button', { name: 'Reveal model outcome' });
  const prediction = page.getByLabel('Predict the crumb texture');
  const network = page.locator('#network path');
  const rows = page.locator('#results tr');

  for (const [count, guess, strands] of [
    [20, 'Tougher', 29], [3, 'Tender', 8], [10, 'Moderately firm', 17], [3, 'Tougher', 8],
  ]) {
    await page.getByRole('radio', { name: String(count), exact: true }).check();
    await expect(reveal).toBeDisabled();
    await prediction.selectOption(guess);
    await reveal.click();
    await expect(network).toHaveCount(strands);
    if (count === 20) await page.locator('#model').screenshot({ path: info.outputPath('gluten-model.png') });
    await page.getByRole('button', { name: 'Try another treatment' }).click();
    await expect(page.locator('#model')).toBeHidden();
    await expect(reveal).toBeDisabled();
  }
  await expect(rows.locator('td:first-child')).toHaveText(['3 kneads', '10 kneads', '20 kneads']);
  await expect(rows.first().locator('td').nth(1)).toHaveText('Tougher');
});
