import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const folder = process.env.QLEARN_ORIGINALS;
const sourceURL = 'http://qlearn-original.invalid/';

async function loadOriginal(page, number) {
  const files = await readdir(folder);
  const prefix = new RegExp('^Simulator ' + number + '\\b', 'i');
  const matches = files.filter((file) => prefix.test(file) && /\.html?$/i.test(file));
  expect(matches.length, 'Exactly one source for simulation ' + number).toBe(1);
  const html = await readFile(join(folder, matches[0]));
  await page.route('**/*', (route) => route.request().url() === sourceURL
    ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
    : route.abort());
  await page.goto(sourceURL);
}

const exercises = {
  '02': async (page) => {
    await page.locator('[data-page="model"]').click();
    await expect(page.locator('#run')).toBeDisabled();
    for (const [kneads, strands] of [[20, 29], [3, 8], [10, 17], [3, 8]]) {
      await page.locator('[data-kneads="' + kneads + '"]').click();
      await expect(page.locator('#run')).toBeDisabled();
      await page.locator('[data-texture]').first().click();
      await page.locator('#run').click();
      await expect(page.locator('#strands path')).toHaveCount(strands);
      await page.locator('#reset').click();
    }
    await expect(page.locator('#trialRows tr')).toHaveCount(3);
    await expect(page.locator('#trialRows tr td:first-child')).toHaveText(['3', '10', '20']);
    await page.locator('[data-page="prepare"]').click();
    await expect(page.locator('#variableQuestions .options')).toHaveCount(5);
    for (const control of (await page.locator('#controls [data-good="1"]').all()).slice(0, 5)) await control.check();
    await page.locator('#checkControls').click();
    await expect(page.locator('#controlsFeedback')).toContainText('Good selection');
    await page.locator('[data-page="mystery"]').click();
    for (const stage of await page.locator('[data-question]').all()) {
      await stage.locator('[data-correct="1"]').click();
    }
    await expect(page.locator('#caseSolved')).toBeVisible();
    await page.locator('#restartCaseEnd').click();
    await expect(page.locator('.caseStage:visible')).toHaveCount(1);
  },
  '03': async (page) => {
    await page.locator('[data-tab="experiment"]').click();
    for (const stage of ['soft', 'firm', 'over']) {
      await page.locator('button[data-stage="' + stage + '"]').click();
      await expect(page.locator('#run')).toBeDisabled();
      await page.locator('[data-guess]').first().click();
      await page.locator('#run').click();
      await expect(page.locator('#outcome')).toBeVisible();
      await page.locator('#reset').click();
    }
    await page.locator('[data-tab="case"]').click();
    await expect(page.locator('#caseCounter')).toContainText('1 of 7');
  },
  '04': async (page) => {
    await page.locator('[data-tab="experiment"]').click();
    await expect(page.locator('#run')).toBeDisabled();
    await page.locator('[data-val="brown"]').click();
    await page.locator('[data-val="crowded"]').click();
    await expect(page.locator('#run')).toBeDisabled();
    await page.locator('[data-val="patchy"]').click();
    await page.locator('#run').click();
    await expect(page.locator('#outcome')).toBeVisible();
    await page.locator('#clear').click();
    await page.locator('[data-tab="case"]').click();
    await expect(page.locator('#casenext')).toBeDisabled();
  },
  '05': async (page) => {
    await page.locator('[name="sugar"][value="brown"]').check();
    await page.locator('#temp').fill('210');
    await page.locator('#record').click();
    await expect(page.locator('#log')).toContainText('Brown');
    await page.locator('#reset').click();
    await expect(page.locator('#temp')).toHaveValue('190');
    await page.locator('#clearLog').click();
    await expect(page.locator('#log')).not.toContainText('Brown');
    await expect(page.locator('#copyTables')).toBeVisible();
  },
  '06': async (page) => {
    await expect(page.locator('[name="stage"]')).toHaveCount(4);
    await page.locator('#nextStage').click();
    await expect(page.locator('[name="stage"]:checked')).toHaveValue('1');
    await page.locator('#resetStage').click();
    await expect(page.locator('[name="stage"]:checked')).toHaveValue('0');
    await expect(page.locator('#predictionTable [contenteditable]').first()).toBeEditable();
    await expect(page.locator('#copyTables')).toBeVisible();
  },
  '07': async (page) => {
    await expect(page.locator('#sauceBtns button')).toHaveCount(3);
    await page.locator('#sauceBtns button').nth(1).click();
    await expect(page.locator('#sauceTitle')).toContainText('Hollandaise');
    await expect(page.locator('#moleculeBtns button')).toHaveCount(4);
    await expect(page.locator('#problemBtns button')).toHaveCount(5);
    await page.locator('#caseReset').click();
    await expect(page.locator('#caseNext')).toBeDisabled();
  },
  '08': async (page) => {
    await expect(page.locator('#stageBtns button')).toHaveCount(5);
    const initial = await page.locator('#stageTitle').textContent();
    await page.locator('#stageBtns button').nth(3).click();
    await expect(page.locator('#stageTitle')).not.toHaveText(initial);
    await expect(page.locator('#factorBtns button')).toHaveCount(5);
    await page.locator('#resetCase').click();
    await expect(page.locator('#nextCase')).toBeDisabled();
  },
  '09': async (page) => {
    await expect(page.locator('#flavourButtons button')).toHaveCount(5);
    await page.locator('#flavourButtons button').nth(1).click();
    await expect(page.locator('#flavourHeading')).toContainText('Sourness');
    await expect(page.locator('#heatButtons button')).toHaveCount(5);
    await page.locator('#heatButtons button').last().click();
    await expect(page.locator('#heatTag')).toHaveText('POST-COOKING');
    await page.locator('#caseReset').click();
    await expect(page.locator('#caseNext')).toBeDisabled();
  },
  '10': async (page) => {
    await expect(page.locator('#stationList button')).toHaveCount(10);
    for (let question = 0; question < 20; question++) {
      await expect(page.locator('#nextBtn')).toBeDisabled();
      await page.locator('#options button').first().click();
      await expect(page.locator('#nextBtn')).toBeEnabled();
      await page.locator('#nextBtn').click();
    }
    await expect(page.locator('#finalScore')).toContainText('/ 20');
    await expect(page.locator('#review')).toBeVisible();
    await expect(page.locator('#copyReport')).toBeVisible();
    await page.locator('#again').click();
    await expect(page.locator('#nextBtn')).toBeDisabled();
    await expect(page.locator('#summary')).toBeHidden();
  },
};

for (const [number, exercise] of Object.entries(exercises)) {
  test('original simulation ' + number + ' behaviour', async ({ page }) => {
    test.skip(!folder, 'Set QLEARN_ORIGINALS to a local source folder.');
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.name));
    await loadOriginal(page, number);
    await exercise(page);
    expect(errors).toEqual([]);
  });
}
