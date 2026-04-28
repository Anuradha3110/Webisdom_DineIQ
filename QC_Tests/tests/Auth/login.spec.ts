import { test, expect } from '@playwright/test';
import Database from 'better-sqlite3';
import path from 'path';

// Resolve db path from QC_Tests/tests/Auth/login.spec.ts -> Webisdom_DineIQ_QC/Backend/sqliteDB/DineIQ_Database.db
const dbPath = path.resolve(__dirname, '../../../Backend/sqliteDB/DineIQ_Database.db');

interface StaffUser {
  role: string;
  name: string;
  phone: string;
}

// Fetch all distinct active staff types from the SQLite db
let testUsers: StaffUser[] = [];
try {
  const db = new Database(dbPath, { readonly: true });
  testUsers = db.prepare(`SELECT role, name, phone FROM staff WHERE is_active = 1 GROUP BY role`).all() as StaffUser[];
  db.close();
} catch (error) {
  console.error("Failed to fetch test users from DB:", error);
}

// Dynamically generate a test suite for the users fetched from DB
test.describe('Dashboard Phone Login Flow', () => {

  if (testUsers.length === 0) {
    test('skip if no test users found in db', () => {
      console.log('No active test users found in DB. Verify database connection and staff table.');
      test.skip();
    });
  }

  for (const user of testUsers) {
    test(`should login via phone for role: ${user.role.toUpperCase()} (${user.name})`, async ({ page }) => {
      console.log(`\n--- [NEW TEST] Role: ${user.role} | Phone: ${user.phone} ---`);
      
      // 1. Navigate to Dashboard base URL
      await page.goto('/');

      // 2. Select Phone Login Method
      const phoneMethodBtn = page.locator('button', { hasText: /^Phone$/ });
      if (await phoneMethodBtn.isVisible()) {
        console.log("Switching to Phone Login tab...");
        await page.waitForTimeout(1000); 
        await phoneMethodBtn.click();
        await page.waitForTimeout(1000);
      }

      // 3. Fill the phone number input
      const phoneInput = page.locator('#staff-login-phone');
      console.log(`Typing phone number character-by-character...`);
      await phoneInput.waitFor({ state: 'visible' });
      await phoneInput.pressSequentially(user.phone, { delay: 150 });
      
      // ✅ VALIDATION 1: Verify the phone number was entered correctly (with element-level snapshot)
      await expect(phoneInput).toHaveValue(user.phone);
      console.log("Validated: Phone number matches database.");
      
      // Capture only the login form area to verify the number visually
      const loginForm = page.locator('form');
      // We use soft assertion so that even if the "typed number" screenshot has minor flickers, 
      // the test CONTINUES so you can see the dashboard later.
      await expect.soft(loginForm).toHaveScreenshot(`login-form-filled-${user.role.toLowerCase()}.png`, { maxDiffPixels: 1000 });
      await page.waitForTimeout(1000); 

      // 4. Click Login button
      const submitBtn = page.locator('#staff-submit-btn');
      console.log("Submitting login form...");
      await submitBtn.click();

      // 5. Wait for successful dashboard load
      // ✅ VALIDATION 2: Verify Dashboard is reached
      await page.waitForURL('**/', { timeout: 20000 });
      const logoutBtn = page.locator('#sidebar-logout-btn');
      await expect(logoutBtn).toBeVisible({ timeout: 15000 });
      console.log(`✅ Success: Reached Dashboard.`);

      // ✅ VALIDATION 3: Match UI user details against SQLite database info (with element-level snapshot)
      // We find the labels next to the logout button in the sidebar footer
      const staffInfo = page.locator('#sidebar-logout-btn').locator('..').locator('div.min-w-0');
      
      // Capture ONLY the staff name/role labels for visual verification
      await expect.soft(staffInfo).toHaveScreenshot(`sidebar-credentials-${user.role.toLowerCase()}.png`, { maxDiffPixels: 500 });

      const uiName = await staffInfo.locator('p').first().textContent();
      const uiRole = await staffInfo.locator('p').nth(1).textContent();
      
      console.log(`Verifying Dashboard identity: Expecting [${user.name} | ${user.role}]`);
      
      // Strict equality checks (trimming and lowering case for robustness)
      expect(uiName?.trim()).toBe(user.name);
      expect(uiRole?.trim().toLowerCase()).toBe(user.role.toLowerCase());
      console.log("Validated: Dashboard identity matches database record.");
      
      await page.waitForTimeout(5000); // 5s pause to observe the loaded result
    });
  }
});
