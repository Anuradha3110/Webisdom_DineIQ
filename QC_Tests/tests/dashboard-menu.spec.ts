import { test, expect } from '@playwright/test';

test.describe('Dashboard Initial QC', () => {
  const TEST_PHONE = '9876543210';

  test('should login via phone and view menu page successfully', async ({ page }) => {
    // 1. Navigate to the base URL (which should correctly redirect to Login or show Login directly)
    await page.goto('/');

    // 2. Select Phone Login Method (if there is a toggle). 
    // Usually clicking it ensures the right form is shown.
    // Based on `LoginPage.tsx`: loginMethod === 'phone' tab. The button has text 'Phone'
    const phoneMethodBtn = page.locator('button', { hasText: /^Phone$/ });
    if (await phoneMethodBtn.isVisible()) {
      await phoneMethodBtn.click();
    }

    // 3. Fill the phone number
    const phoneInput = page.locator('#staff-login-phone');
    await phoneInput.waitFor();
    await phoneInput.fill(TEST_PHONE);

    // 4. Click the Login button
    // Based on `LoginPage.tsx`: id="staff-submit-btn" text is "Login with Phone"
    const submitBtn = page.locator('#staff-submit-btn');
    await page.waitForTimeout(2000); // Visual pause before clicking login
    await submitBtn.click();

    // 5. Wait for successful login to complete and dashboard to load
    // We can wait for the Analytics H1 or just the URL.
    await page.waitForURL('http://localhost:8080/');
    
    // Once dashboard loads, use SPA navigation via sidebar
    await page.waitForTimeout(2000); // Visual pause before clicking Menu
    const menuLink = page.locator('a', { hasText: /^Menu$/ });
    await menuLink.click();
    await page.waitForURL('**/menu');

    // 6. Wait for the menu page to load fully.
    await expect(page.locator('h1', { hasText: 'Menu' })).toBeVisible();

    // Wait for the data fetch to complete
    const refreshBtn = page.locator('button', { hasText: 'Refresh' });
    await expect(refreshBtn).toBeEnabled({ timeout: 10000 });

    // Wait until the data table is rendered
    await expect(page.getByRole('table')).toBeVisible();

    await page.waitForTimeout(3000); // Final visual pause to let the user admire the loaded menu

    // 7. Visual QC Baseline comparison through Pagination View
    let pageIndex = 1;
    let hasNext = true;

    while (hasNext) {
      await expect(page).toHaveScreenshot(`dashboard-menu-page-${pageIndex}.png`, {
        maxDiffPixels: 100, // Allow slight unnoticeable pixel variations
        mask: [
          // Mask the live clock in the sidebar which updates every second 
          // and causes the screenshot comparison to fail.
          page.locator('.animate-pulse').locator('..')
        ]
      });

      const nextBtn = page.locator('button', { hasText: 'Next' });

      if (await nextBtn.isVisible() && await nextBtn.isEnabled()) {
        await page.waitForTimeout(1000); // Visual pause before clicking Next
        await nextBtn.click();
        await page.waitForTimeout(2000); // Visual pause to absorb the new page view
        pageIndex++;
      } else {
        hasNext = false;
      }
    }
  });
});
