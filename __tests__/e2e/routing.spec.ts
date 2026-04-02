import { test, expect } from "@playwright/test";
import { loginViaApi, TEST_ACCOUNTS } from "./helpers";

test.describe("Routing - Guards & Navigation", () => {
  // ---------------------------------------------------------------
  // T-21: Unauthenticated user visits /researchers -> redirected to /login
  // ---------------------------------------------------------------
  test("T-21: unauthenticated user visiting /researchers is redirected to /login", async ({
    page,
  }) => {
    // Make sure no token is present
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.removeItem("accessToken");
      document.cookie =
        "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    });

    await page.goto("/researchers");

    // Should be redirected to /login
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  // ---------------------------------------------------------------
  // T-22: Authenticated user visits /login -> redirected to main page
  // ---------------------------------------------------------------
  test("T-22: authenticated user visiting /login is redirected to main page", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(
      page,
      TEST_ACCOUNTS.admin.email,
      TEST_ACCOUNTS.admin.password
    );

    // Navigate to /login while already authenticated
    await page.goto("/login");

    // ADMIN should be redirected to /researchers (their main page)
    await expect(page).toHaveURL(/\/researchers/, { timeout: 10000 });
  });

  test("T-22b: authenticated CRC visiting /login is redirected to /mypage", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(
      page,
      TEST_ACCOUNTS.crc.email,
      TEST_ACCOUNTS.crc.password
    );

    await page.goto("/login");

    // CRC should be redirected to /mypage
    await expect(page).toHaveURL(/\/mypage/, { timeout: 10000 });
  });

  // ---------------------------------------------------------------
  // T-24: ADMIN sees "연구자 관리" in nav, CRC does not
  // ---------------------------------------------------------------
  test('T-24: ADMIN sees "연구자 관리" nav link', async ({ page }) => {
    await page.goto("/");
    await loginViaApi(
      page,
      TEST_ACCOUNTS.admin.email,
      TEST_ACCOUNTS.admin.password
    );
    await page.goto("/researchers");

    // Wait for navigation to render
    const nav = page.locator("nav");
    await expect(nav).toBeVisible({ timeout: 10000 });

    // ADMIN should see "연구자 관리" link in the navigation
    await expect(nav.locator("text=연구자 관리")).toBeVisible();

    // ADMIN should also see "마이페이지" link
    await expect(nav.locator("text=마이페이지")).toBeVisible();
  });

  test('T-24b: CRC does NOT see "연구자 관리" nav link', async ({ page }) => {
    await page.goto("/");
    await loginViaApi(
      page,
      TEST_ACCOUNTS.crc.email,
      TEST_ACCOUNTS.crc.password
    );
    await page.goto("/mypage");

    // Wait for navigation to render
    const nav = page.locator("nav");
    await expect(nav).toBeVisible({ timeout: 10000 });

    // CRC should NOT see "연구자 관리" link
    await expect(nav.locator("text=연구자 관리")).toHaveCount(0);

    // CRC should see "마이페이지" link
    await expect(nav.locator("text=마이페이지")).toBeVisible();
  });
});
