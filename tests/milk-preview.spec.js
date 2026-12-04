import { expect, test } from '@playwright/test';

test('milk bottle pours into the bowl, then resets without external assets', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const requests = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto('./milk-preview.html');
  const pour = page.getByRole('button', { name: 'Pour milk' });
  const reset = page.getByRole('button', { name: 'Reset', exact: true });
  const canvas = page.locator('canvas');
  // Page clipping avoids locator scroll/stability animation-frame waits while
  // the application clock is paused for a deterministic pose capture.
  const capture = async (path) => page.screenshot({ clip: await canvas.boundingBox(), ...(path ? { path } : {}) });
  await expect(pour).toBeEnabled();
  const rest = await capture(info.outputPath('milk-bottle.png'));
  // Freeze the test clock between poses. Screenshot latency must not decide
  // which pose is compared; normal-speed scone motion is recorded separately.
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await pour.click();
  await expect(pour).toBeDisabled();
  // Capture the middle of the clip for visual review.
  // Jump to the pose instead of queuing every intermediate software-GPU frame.
  await page.clock.fastForward(1400);
  const pouring = await capture(info.outputPath('milk-pouring.png'));
  await page.clock.fastForward(1600);
  await expect(page.getByRole('status')).toContainText('Pour complete');
  const settled = await capture(info.outputPath('milk-settled.png'));
  expect(pouring.equals(settled)).toBe(false);
  expect(rest.equals(settled)).toBe(false);

  await reset.click();
  await expect(pour).toBeEnabled();
  expect((await capture()).equals(rest)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await pour.press('Enter');
  await expect(page.getByRole('status')).toContainText('Pour complete');
  expect((await capture()).equals(settled)).toBe(true);
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});
