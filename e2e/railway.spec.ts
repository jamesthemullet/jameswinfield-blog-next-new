import { expect, type Locator, test } from '@playwright/test';

// A Stop's clickable <g> spans from its circle marker down to its label; the gap between
// them isn't painted, so click the circle itself, as a real pointer would.
function clickStop(stop: Locator) {
  return stop.locator('circle').first().click();
}

test.describe('Railway map on a phone viewport', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('renders without horizontal overflow', async ({ page }) => {
    await page.goto('/railway');

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(375);
  });

  test('opening a Stop card stays within the viewport', async ({ page }) => {
    await page.goto('/railway');

    await clickStop(page.getByRole('button', { name: /Projects Line:/ }).first());

    const card = page.getByRole('region');
    await expect(card).toBeVisible();
    const box = await card.boundingBox();
    expect(box).not.toBeNull();
    if (box) expect(box.x + box.width).toBeLessThanOrEqual(375);
  });
});

test('every Stop on the Railway links to a page that resolves', async ({ page }) => {
  await page.goto('/railway');

  const stopCount = await page.getByRole('button', { name: /Projects Line:/ }).count();
  expect(stopCount).toBeGreaterThan(0);

  for (let index = 0; index < stopCount; index++) {
    await clickStop(page.getByRole('button', { name: /Projects Line:/ }).nth(index));

    const link = page.getByRole('link', { name: /^View .+ →$/ });
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();

    const response = await page.request.get(href as string);
    expect(response.ok()).toBe(true);

    await page.getByRole('button', { name: /^Close /i }).click();
  }
});
