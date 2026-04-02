import { test, expect } from "@playwright/test";
import { loginViaApi, TEST_ACCOUNTS } from "./helpers";

test.describe("MyPage - Info, Delete, Logout", () => {
  // ---------------------------------------------------------------
  // T-17: DM logs in -> /mypage -> clicks delete -> confirms ->
  //       redirected to /login
  // ---------------------------------------------------------------
  test("T-17: DM deletes own account and is redirected to /login", async ({
    page,
  }) => {
    // First, create a temporary account that we can safely delete
    const tempEmail = `dm_delete_${Date.now()}@e2e.test`;
    const tempPassword = "testpw123";
    const tempName = "삭제테스트DM";

    // Sign up a new user
    const signupRes = await page.request.post(
      "http://localhost:8080/api/auth/signup",
      { data: { email: tempEmail, password: tempPassword, name: tempName } }
    );
    const signupBody = await signupRes.json();
    expect(signupBody.status).toBe(201);

    // The new user starts as NOT_APPROVAL, which also has delete permission
    // Log in as the new user
    await page.goto("/");
    await loginViaApi(page, tempEmail, tempPassword);
    await page.goto("/mypage");

    await expect(page.locator("h1")).toHaveText("마이페이지", {
      timeout: 10000,
    });

    // Verify user info is displayed
    await expect(page.locator("text=" + tempEmail)).toBeVisible();
    await expect(page.locator("text=" + tempName)).toBeVisible();

    // Click the delete button
    const deleteButton = page.locator("button", { hasText: "계정 삭제" });
    await expect(deleteButton).toBeVisible();
    await deleteButton.click();

    // Confirmation modal should appear
    await expect(
      page.locator("text=계정을 삭제하면 복구할 수 없습니다")
    ).toBeVisible();

    // Click the confirm delete button in the modal
    const confirmButton = page.locator(".fixed button", { hasText: "삭제" });
    await confirmButton.click();

    // Should be redirected to /login after account deletion
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });

    // Token should be cleared
    const token = await page.evaluate(() =>
      localStorage.getItem("accessToken")
    );
    expect(token).toBeFalsy();
  });

  // ---------------------------------------------------------------
  // T-18: ADMIN logs in -> /mypage -> no delete button visible
  // ---------------------------------------------------------------
  test("T-18: ADMIN mypage does not show delete button", async ({ page }) => {
    await page.goto("/");
    await loginViaApi(
      page,
      TEST_ACCOUNTS.admin.email,
      TEST_ACCOUNTS.admin.password
    );
    await page.goto("/mypage");

    await expect(page.locator("h1")).toHaveText("마이페이지", {
      timeout: 10000,
    });

    // ADMIN info should be shown
    await expect(
      page.locator("text=" + TEST_ACCOUNTS.admin.email)
    ).toBeVisible();

    // Delete button should NOT be visible for ADMIN
    const deleteButton = page.locator("button", { hasText: "계정 삭제" });
    await expect(deleteButton).toHaveCount(0);

    // Logout button should still be visible
    const logoutButton = page.locator("button", { hasText: "로그아웃" });
    await expect(logoutButton).toBeVisible();
  });

  // ---------------------------------------------------------------
  // T-23: User clicks logout -> redirected to /login
  // ---------------------------------------------------------------
  test("T-23: user clicks logout and is redirected to /login", async ({
    page,
  }) => {
    await page.goto("/");
    await loginViaApi(
      page,
      TEST_ACCOUNTS.dm.email,
      TEST_ACCOUNTS.dm.password
    );
    await page.goto("/mypage");

    await expect(page.locator("h1")).toHaveText("마이페이지", {
      timeout: 10000,
    });

    // Click the logout button on the mypage card (not the nav)
    const logoutButton = page
      .locator(".max-w-lg button", { hasText: "로그아웃" });
    await expect(logoutButton).toBeVisible();
    await logoutButton.click();

    // Should be redirected to /login
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });

    // Token should be removed
    const token = await page.evaluate(() =>
      localStorage.getItem("accessToken")
    );
    expect(token).toBeFalsy();
  });
});
