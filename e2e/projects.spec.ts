import { expect, test } from '@playwright/test';

test('projects page renders at least one project card', async ({ page }) => {
  await page.goto('/projects');

  const projectCards = page.locator('article h2');

  await expect(projectCards.first()).toBeVisible();
  expect(await projectCards.count()).toBeGreaterThan(0);
});
