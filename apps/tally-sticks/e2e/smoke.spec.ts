import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const ALEX = 'Alex Rivera';

test('smoke & AC5: loads split tally rack, switches lenses, and agrees with variance table for selected month', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await openApp(page, '/', ALEX);
  await expect(page.getByTestId('tally-rack-svg')).toBeVisible();

  // Record variance on the SVG stick for CLD-01
  const stickVar = await page.getByTestId('tally-stick-CLD-01').getAttribute('data-variance');
  expect(stickVar).not.toBeNull();

  // Switch lens
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Price vs volume' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: 'Price vs volume' })).toBeChecked();

  // Switch to List view and verify exact same variance for CLD-01
  await page.getByRole('radio', { name: 'List' }).click();
  const rowVar = await page.getByTestId('variance-row-CLD-01').getAttribute('data-variance');
  expect(rowVar).toBe(stickVar);

  // Switch back to Rack
  await page.getByRole('radio', { name: 'Rack' }).click();
  await expect(page.getByTestId('tally-rack-svg')).toBeVisible();

  expect(errors).toEqual([]);
});

test('tools: Harbour master logs a variance note and Reforecast shows padding flag', async ({ page }) => {
  await openApp(page, '/harbour', ALEX);
  await page.getByLabel('Variance explanation').fill('Emergency GPU burst for holiday load test.');
  await page.getByRole('button', { name: 'Log variance note' }).click();
  await expect(page.getByText('Emergency GPU burst for holiday load test.')).toBeVisible();

  await openApp(page, '/reforecast', ALEX);
  await expect(page.getByText('padding')).toBeVisible();
});

test('nowebgl fallback renders full SVG tally rack cleanly', async ({ page }) => {
  await openApp(page, '/?nowebgl=1', ALEX);
  await expect(page.getByTestId('tally-rack-svg')).toBeVisible();
});
