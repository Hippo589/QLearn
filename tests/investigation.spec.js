import { expect, test } from '@playwright/test';

test('runs all treatments with explicit kneads and resets the comparison', async ({ page }) => {
  await page.goto('./');
  for (const count of [3, 10, 20]) {
    await page.getByRole('radio', { name: String(count), exact: true }).check();
    await page.getByLabel('Your prediction').fill('The texture will change.');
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
    await expect(page.getByRole('listitem').filter({ hasText: count + ' kneads.' })).toContainText('The texture will change.');
    await page.getByRole('button', { name: 'Start next trial' }).click();
  }
  await expect(page.getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Reset investigation' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add flour' })).toBeVisible();
});

test('renders local assets and the flour stage with the internet blocked', async ({ page }, info) => {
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
  await page.screenshot({ path: info.outputPath('bowl.png') });
  await page.getByRole('button', { name: 'Add flour' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath('flour.png') });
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
    await page.getByRole('button', { name: 'Add flour' }).tap();
    await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally {
    await page.close();
  }
});

test('animates flour and prevents overlapping actions', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await expect(page.locator('canvas')).toBeVisible();
  const advance = page.getByRole('button', { name: 'Add flour' });
  await advance.click();
  await expect(advance).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reset investigation' })).toBeDisabled();
  await page.screenshot({ path: info.outputPath('flour-in-motion.png') });
  await expect(page.getByRole('button', { name: 'Add cream' })).toBeEnabled();
  await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeVisible();
});
