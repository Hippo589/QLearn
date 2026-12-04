import { expect, test } from '@playwright/test';

async function ready(page) {
  await page.goto('./');
  await expect(page.locator('#scene')).toHaveAttribute('data-state', 'ready');
  await expect(page.locator('canvas')).toBeVisible();
}

async function beginKneading(page) {
  await page.getByLabel('Predict the crumb texture').selectOption('Tender');
  for (const action of ['Add flour', 'Add cream', 'Add lemonade', 'Mix', 'Transfer dough']) {
    await page.getByRole('button', { name: action, exact: true }).click();
  }
  await expect(page.getByRole('button', { name: 'Knead once' })).toBeEnabled();
}

test('delayed graphics cannot lose the prediction or advance an invisible batch', async ({ page }) => {
  let release;
  const assetGate = new Promise((resolve) => { release = resolve; });
  await page.route(/\/assets\/bench-[^/]+\.js(?:\?.*)?$/, async (route) => {
    await assetGate;
    await route.continue();
  });
  try {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Predict the crumb texture').selectOption('Tender');
    await expect(page.locator('#scene')).toHaveAttribute('data-state', 'loading');
    await expect(page.getByRole('button', { name: 'Add flour' })).toBeDisabled();
    // The non-3D route remains usable during a slow graphics download.
    await page.getByRole('button', { name: 'Reveal model outcome' }).click();
    await expect(page.locator('#model')).toBeVisible();
    release();
    await expect(page.locator('#scene')).toHaveAttribute('data-state', 'ready');
    await expect(page.getByLabel('Predict the crumb texture')).toHaveValue('Tender');
    await expect(page.getByRole('button', { name: 'Add flour' })).toBeEnabled();
    await expect(page.locator('#results tr')).toHaveCount(1);
    await page.getByRole('button', { name: 'Add flour' }).click();
    await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
  } finally {
    release();
  }
});

test('rapid input cannot duplicate a knead and resizing preserves the active action', async ({ page }) => {
  await ready(page);
  await beginKneading(page);
  await page.getByLabel('Reduce motion', { exact: true }).uncheck();
  await page.locator('#advance').evaluate((button) => {
    for (let index = 0; index < 12; index++) button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await expect(page.locator('#advance')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reset investigation' })).toBeDisabled();
  await page.setViewportSize({ width: 820, height: 920 });
  await expect(page.locator('#advance')).toBeEnabled();
  await expect(page.locator('#step-detail')).toContainText('1 of 3 kneads completed.');
  await expect(page.locator('#action-progress')).toHaveJSProperty('value', 1);
  await page.getByLabel('Reduce motion', { exact: true }).check();
  await page.getByRole('button', { name: 'Knead once' }).click();
  await expect(page.locator('#step-detail')).toContainText('2 of 3 kneads completed.');
  await page.getByRole('button', { name: 'Knead once' }).click();
  await expect(page.getByRole('button', { name: 'Shape dough' })).toBeEnabled();
});

test('motion, mute and Science Vision controls remain independent of the investigation', async ({ page }) => {
  await ready(page);
  const motion = page.getByLabel('Reduce motion', { exact: true });
  await expect(motion).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  const sound = page.getByRole('button', { name: 'Sound off', exact: true });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await expect(page.getByRole('button', { name: 'Sound on', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Sound on', exact: true }).click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#science-toggle').press('Enter');
  await expect(page.locator('#science-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#science-description')).toContainText('dry flour');
  await beginKneading(page);
  await page.getByRole('button', { name: 'Knead once' }).click();
  await expect(page.locator('#science-description')).toContainText('counter records');
  await expect(page.locator('#science-network path')).not.toHaveCount(0);
  await page.getByRole('button', { name: 'Reset investigation' }).click();
  await expect(motion).toBeChecked();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#science-description')).toContainText('dry flour');
  await expect(page.getByText(/teacher preview/i)).toHaveCount(0);
});

test('losing WebGL retains the educational state and enables the text route', async ({ page }) => {
  await ready(page);
  await beginKneading(page);
  await page.getByRole('button', { name: 'Knead once' }).click();
  await page.locator('canvas').evaluate((canvas) => canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  await expect(page.locator('#scene')).toHaveAttribute('data-state', 'unavailable');
  await expect(page.getByText('3D is unavailable.', { exact: false })).toBeVisible();
  await expect(page.locator('#step-detail')).toContainText('1 of 3 kneads completed.');
  await page.getByRole('button', { name: 'Knead once' }).click();
  await page.getByRole('button', { name: 'Knead once' }).click();
  for (const action of ['Shape dough', 'Cut rounds', 'Bake batch', 'Record trial']) {
    await page.getByRole('button', { name: action, exact: true }).click();
  }
  await expect(page.locator('#results tr')).toContainText('3 kneads');
  await expect(page.locator('#results tr')).toContainText('Tender');
});

test('touch completes a narrow-layout batch with reduced motion', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  try {
    await page.goto(baseURL);
    await expect(page.locator('#scene')).toHaveAttribute('data-state', 'ready');
    await page.getByLabel('Predict the crumb texture').selectOption('Tender');
    for (const action of ['Add flour', 'Add cream', 'Add lemonade', 'Mix', 'Transfer dough',
      'Knead once', 'Knead once', 'Knead once', 'Shape dough', 'Cut rounds', 'Bake batch', 'Record trial']) {
      await page.getByRole('button', { name: action, exact: true }).tap();
    }
    await expect(page.locator('#results tr')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await expect(page.locator('#observations tbody td').filter({ hasText: /\S/ })).toHaveCount(3);
  } finally {
    await context.close();
  }
});
