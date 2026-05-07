import { test, expect } from '@playwright/test';

/**
 * Inventory e2e — runs against `pnpm start` + local Supabase.
 *
 * Each test signs up a fresh user (local Supabase has email confirmations
 * disabled by default) so RLS isolation is real, not mocked.
 */

const uniqueEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.local`;

async function signupNewUser(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/signup');
  await page.getByLabel(/email/i).fill(uniqueEmail());
  await page.getByLabel(/password/i).fill('password');
  await page.getByRole('button', { name: /create account/i }).click();
  await page.waitForURL(/\/inventory/);
}

test.describe('inventory', () => {
  test('add → list → edit → delete', async ({ page }) => {
    await signupNewUser(page);

    // Empty state
    await expect(page.getByText(/your fridge is empty/i)).toBeVisible();

    // Add an item
    await page.getByRole('button', { name: /add/i }).click();
    await page.getByLabel(/^name$/i).fill('tomato');
    await page.getByLabel(/^quantity$/i).fill('3');
    await page.getByLabel(/^expires$/i).fill('2026-05-12');
    await page.getByRole('button', { name: /^save$/i }).click();

    const item = page.getByTestId('fridge-item').first();
    await expect(item).toContainText('tomato');
    await expect(item).toContainText('3');

    // Edit it
    await item.getByRole('button', { name: /edit/i }).click();
    await page.getByLabel(/^quantity$/i).fill('5');
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(item).toContainText('5');

    // Delete it
    await item.getByRole('button', { name: /remove/i }).click();
    await page.getByRole('button', { name: /^remove$/i }).click();
    await expect(page.getByText(/your fridge is empty/i)).toBeVisible();
  });

  test('items expiring within 3 days surface with the soon/urgent badge', async ({
    page,
  }) => {
    await signupNewUser(page);

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const isoTomorrow = tomorrow.toISOString().slice(0, 10);

    await page.getByRole('button', { name: /add/i }).click();
    await page.getByLabel(/^name$/i).fill('basil');
    await page.getByLabel(/^expires$/i).fill(isoTomorrow);
    await page.getByRole('button', { name: /^save$/i }).click();

    const item = page.getByTestId('fridge-item').first();
    await expect(item).toContainText(/Urgent/);
  });
});
