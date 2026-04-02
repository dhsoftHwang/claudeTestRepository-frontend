import { test, expect } from "@playwright/test";
import { TEST_ACCOUNTS } from "./helpers";

test.describe("Auth - Signup & Login", () => {
  // ---------------------------------------------------------------
  // T-01: Signup with valid data -> redirected to /login
  // ---------------------------------------------------------------
  test("T-01: signup with valid data redirects to /login", async ({ page }) => {
    // Generate a unique email to avoid collisions across runs
    const uniqueEmail = `testuser_${Date.now()}@e2e.test`;

    await page.goto("/signup");
    await expect(page.locator("h1")).toHaveText("회원가입");

    await page.locator('input[type="email"]').fill(uniqueEmail);
    await page.locator('input[type="password"]').fill("testpassword123");
    // The name input is the text-type input
    await page.locator('input[type="text"]').fill("E2E테스터");

    await page.locator('button[type="submit"]').click();

    // Should redirect to /login after successful signup
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  // ---------------------------------------------------------------
  // T-02: Signup with duplicate email -> shows error
  // ---------------------------------------------------------------
  test("T-02: signup with duplicate email shows error", async ({ page }) => {
    await page.goto("/signup");

    // Use an email that already exists in the test DB
    await page.locator('input[type="email"]').fill(TEST_ACCOUNTS.admin.email);
    await page.locator('input[type="password"]').fill("anypassword");
    await page.locator('input[type="text"]').fill("중복테스트");

    await page.locator('button[type="submit"]').click();

    // Should show the duplicate email error message
    await expect(page.locator("text=이미 사용 중인 이메일입니다")).toBeVisible({
      timeout: 10000,
    });
  });

  // ---------------------------------------------------------------
  // T-04: Login with valid credentials -> token stored, redirected
  // ---------------------------------------------------------------
  test("T-04: login with valid credentials stores token and redirects", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(page.locator("h1")).toHaveText("로그인");

    await page.locator('input[type="email"]').fill(TEST_ACCOUNTS.admin.email);
    await page.locator('input[type="password"]').fill(TEST_ACCOUNTS.admin.password);

    await page.locator('button[type="submit"]').click();

    // ADMIN should be redirected to /researchers
    await expect(page).toHaveURL(/\/researchers/, { timeout: 10000 });

    // Token should be stored in localStorage
    const token = await page.evaluate(() =>
      localStorage.getItem("accessToken")
    );
    expect(token).toBeTruthy();
  });

  test("T-04b: CRC login redirects to /mypage", async ({ page }) => {
    await page.goto("/login");

    await page.locator('input[type="email"]').fill(TEST_ACCOUNTS.crc.email);
    await page.locator('input[type="password"]').fill(TEST_ACCOUNTS.crc.password);

    await page.locator('button[type="submit"]').click();

    // CRC should be redirected to /mypage
    await expect(page).toHaveURL(/\/mypage/, { timeout: 10000 });
  });

  // ---------------------------------------------------------------
  // T-05: Login with wrong password -> shows error
  // ---------------------------------------------------------------
  test("T-05: login with wrong password shows error", async ({ page }) => {
    await page.goto("/login");

    await page.locator('input[type="email"]').fill(TEST_ACCOUNTS.admin.email);
    await page.locator('input[type="password"]').fill("wrongpassword");

    await page.locator('button[type="submit"]').click();

    await expect(
      page.locator("text=이메일 또는 비밀번호가 올바르지 않습니다")
    ).toBeVisible({ timeout: 10000 });
  });

  // ---------------------------------------------------------------
  // T-06: Login with non-existent email -> same error message
  // ---------------------------------------------------------------
  test("T-06: login with non-existent email shows same error", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.locator('input[type="email"]').fill("nobody@nonexistent.com");
    await page.locator('input[type="password"]').fill("anypassword");

    await page.locator('button[type="submit"]').click();

    // Same error message as wrong password (security: no enumeration)
    await expect(
      page.locator("text=이메일 또는 비밀번호가 올바르지 않습니다")
    ).toBeVisible({ timeout: 10000 });
  });
});
