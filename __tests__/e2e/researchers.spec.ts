import { test, expect } from "@playwright/test";
import { loginViaApi, TEST_ACCOUNTS } from "./helpers";

test.describe("Researchers - List, Detail, Permission", () => {
  // ---------------------------------------------------------------
  // T-07: ADMIN sees full list with management column
  // ---------------------------------------------------------------
  test("T-07: ADMIN sees full researcher list with management column", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(page, TEST_ACCOUNTS.admin.email, TEST_ACCOUNTS.admin.password);
    await page.goto("/researchers");

    // Wait for the table to render
    await expect(page.locator("h1")).toHaveText("연구자 관리");
    await expect(page.locator("table")).toBeVisible({ timeout: 10000 });

    // The management column header should exist for ADMIN
    const headers = page.locator("th");
    await expect(headers.filter({ hasText: "관리" })).toBeVisible();

    // The table should contain researcher rows
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThanOrEqual(5); // At least our 5 test accounts

    // ADMIN should see select dropdowns (permission change) in the management column
    await expect(page.locator("select").first()).toBeVisible();
  });

  // ---------------------------------------------------------------
  // T-08: DM sees list without ADMIN, no management column
  // ---------------------------------------------------------------
  test("T-08: DM sees researcher list without ADMIN and no management column", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(page, TEST_ACCOUNTS.dm.email, TEST_ACCOUNTS.dm.password);
    await page.goto("/researchers");

    await expect(page.locator("table")).toBeVisible({ timeout: 10000 });

    // No management column for DM
    const headers = page.locator("th");
    await expect(headers.filter({ hasText: "관리" })).toHaveCount(0);

    // Should not contain any row with "관리자" (ADMIN) badge
    // The server filters out ADMIN users for DM
    const allCellTexts = await page.locator("tbody tr").allTextContents();
    for (const text of allCellTexts) {
      expect(text).not.toContain("admin@test.com");
    }

    // No select dropdowns (no permission change ability)
    await expect(page.locator("tbody select")).toHaveCount(0);
  });

  // ---------------------------------------------------------------
  // T-09: CRA sees list without ADMIN/DM, no management column
  // ---------------------------------------------------------------
  test("T-09: CRA sees researcher list without ADMIN or DM", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(page, TEST_ACCOUNTS.cra.email, TEST_ACCOUNTS.cra.password);
    await page.goto("/researchers");

    await expect(page.locator("table")).toBeVisible({ timeout: 10000 });

    // No management column for CRA
    const headers = page.locator("th");
    await expect(headers.filter({ hasText: "관리" })).toHaveCount(0);

    // Should not see ADMIN or DM users (server filters them)
    const allCellTexts = await page.locator("tbody tr").allTextContents();
    for (const text of allCellTexts) {
      expect(text).not.toContain("admin@test.com");
      expect(text).not.toContain("dm@test.com");
    }
  });

  // ---------------------------------------------------------------
  // T-10: Click researcher name -> detail page
  // ---------------------------------------------------------------
  test("T-10: clicking researcher name navigates to detail page", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(page, TEST_ACCOUNTS.admin.email, TEST_ACCOUNTS.admin.password);
    await page.goto("/researchers");

    await expect(page.locator("table")).toBeVisible({ timeout: 10000 });

    // Click the first researcher name link
    const firstNameLink = page.locator("tbody tr td a").first();
    const nameText = await firstNameLink.textContent();
    await firstNameLink.click();

    // Should navigate to a detail page
    await expect(page).toHaveURL(/\/researchers\/\d+/, { timeout: 10000 });

    // Detail page should show researcher info
    await expect(page.locator("h1")).toHaveText("연구자 상세 정보");

    // Should show email, name, permission, dates
    await expect(page.locator("dt").filter({ hasText: "이메일" })).toBeVisible();
    await expect(page.locator("dt").filter({ hasText: "이름" })).toBeVisible();
    await expect(page.locator("dt").filter({ hasText: "권한" })).toBeVisible();
    await expect(page.locator("dt").filter({ hasText: "가입일" })).toBeVisible();
    await expect(page.locator("dt").filter({ hasText: "수정일" })).toBeVisible();

    // The name should match what we clicked
    if (nameText) {
      await expect(page.locator("dd").filter({ hasText: nameText })).toBeVisible();
    }
  });

  // ---------------------------------------------------------------
  // T-12: CRC cannot access /researchers (redirected to /mypage)
  // ---------------------------------------------------------------
  test("T-12: CRC is blocked from /researchers", async ({ page }) => {
    await page.goto("/");
    await loginViaApi(page, TEST_ACCOUNTS.crc.email, TEST_ACCOUNTS.crc.password);
    await page.goto("/researchers");

    // CRC should be blocked - either redirected to /mypage or shown an access denied message
    // Based on the route guard: CRC/NOT_APPROVAL -> client-side block
    await page.waitForTimeout(2000);
    const url = page.url();
    const pageText = await page.textContent("body");

    // Either redirected away from /researchers or showing access denied
    const isBlocked =
      !url.includes("/researchers") ||
      (pageText && pageText.includes("접근 권한이 없습니다"));
    expect(isBlocked).toBeTruthy();
  });

  // ---------------------------------------------------------------
  // T-19: ADMIN changes permission via dropdown -> list refreshes
  // ---------------------------------------------------------------
  test("T-19: ADMIN changes researcher permission via dropdown", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(page, TEST_ACCOUNTS.admin.email, TEST_ACCOUNTS.admin.password);
    await page.goto("/researchers");

    await expect(page.locator("table")).toBeVisible({ timeout: 10000 });

    // Find a non-ADMIN researcher's permission dropdown
    // We'll look for a row that is NOT the admin and change its permission
    const rows = page.locator("tbody tr");
    const rowCount = await rows.count();

    let targetRowIndex = -1;
    let originalPermission = "";

    for (let i = 0; i < rowCount; i++) {
      const row = rows.nth(i);
      const select = row.locator("select");
      if ((await select.count()) > 0) {
        const value = await select.inputValue();
        // Pick a non-ADMIN user to avoid complications
        if (value !== "ADMIN") {
          targetRowIndex = i;
          originalPermission = value;
          break;
        }
      }
    }

    // We should have found a target
    expect(targetRowIndex).toBeGreaterThanOrEqual(0);

    const targetSelect = rows.nth(targetRowIndex).locator("select");

    // Determine a new permission (different from the current one)
    const newPermission = originalPermission === "CRA" ? "CRC" : "CRA";

    // Change the permission
    await targetSelect.selectOption(newPermission);

    // Wait for the list to refresh (re-fetched from server)
    await page.waitForTimeout(2000);

    // The dropdown should now show the new value (after refresh)
    // Re-query since the DOM might have been re-rendered
    await expect(page.locator("table")).toBeVisible();

    // Revert the change to keep test data clean
    // Find the row again after refresh
    const refreshedRows = page.locator("tbody tr");
    const refreshedCount = await refreshedRows.count();
    for (let i = 0; i < refreshedCount; i++) {
      const row = refreshedRows.nth(i);
      const select = row.locator("select");
      if ((await select.count()) > 0) {
        const value = await select.inputValue();
        if (value === newPermission) {
          await select.selectOption(originalPermission);
          await page.waitForTimeout(1000);
          break;
        }
      }
    }
  });
});
