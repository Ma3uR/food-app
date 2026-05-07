import { test, expect } from '@playwright/test';

/**
 * Auth e2e — runs against `pnpm start` + local Supabase.
 *
 * Prerequisites:
 *   - `supabase start` is up
 *   - `src/environments/environment.development.ts` has the local URL + anon key
 *   - `supabase/config.toml` has `[auth.email] enable_confirmations = false`
 *     (default for local dev)
 *
 * The signup flow lands on /inventory because the local Supabase instance
 * issues a session immediately when email confirmations are disabled.
 */

const uniqueEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.local`;

test.describe('auth', () => {
  test('signup creates an account and routes to /inventory', async ({ page }) => {
    await page.goto('/signup');

    await page.getByLabel(/email/i).fill(uniqueEmail());
    await page.getByLabel(/password/i).fill('password');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/inventory$/, { timeout: 10_000 });
    expect(page.url()).toContain('/inventory');
  });

  test('login with bad credentials shows the Supabase error', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel(/email/i).fill('nope@test.local');
    await page.getByLabel(/password/i).fill('wrongpassword');
    await page.getByRole('button', { name: /^log in/i }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    expect(page.url()).toContain('/login');
  });

  test('visiting a protected route while signed-out routes to /login with returnTo', async ({
    page,
  }) => {
    await page.goto('/inventory');
    await page.waitForURL(/\/login\?returnTo=%2Finventory/, { timeout: 5_000 });
    expect(page.url()).toContain('returnTo=%2Finventory');
  });
});
