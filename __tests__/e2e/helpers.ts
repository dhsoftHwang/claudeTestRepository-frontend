import { type Page } from "@playwright/test";

const API_BASE = "http://localhost:8080";

interface LoginResult {
  accessToken: string;
}

/**
 * Login via the backend API directly, then inject the token into
 * both localStorage and cookie so the frontend treats the session
 * as authenticated without going through the login UI.
 *
 * Must be called AFTER page.goto() to a page on the same origin,
 * because localStorage is per-origin.  A common pattern is:
 *   await page.goto("/");          // open any page on localhost:3000
 *   await loginViaApi(page, ...);  // set auth state
 *   await page.goto("/researchers"); // navigate to the target page
 */
export async function loginViaApi(
  page: Page,
  email: string,
  password: string
): Promise<string> {
  // Call the real backend login endpoint
  const response = await page.request.post(`${API_BASE}/api/auth/login`, {
    data: { email, password },
  });

  const body = await response.json();
  if (body.status !== 200 || !body.data?.accessToken) {
    throw new Error(
      `loginViaApi failed for ${email}: ${body.message ?? "unknown error"}`
    );
  }

  const token: string = (body as { data: LoginResult }).data.accessToken;

  // Inject token into the browser context (localStorage + cookie)
  await page.evaluate((t: string) => {
    localStorage.setItem("accessToken", t);
    document.cookie = `accessToken=${t}; path=/; SameSite=Lax`;
  }, token);

  return token;
}

/** Test accounts that exist in the backend seed data. */
export const TEST_ACCOUNTS = {
  admin: { email: "admin@test.com", password: "pw123" },
  dm: { email: "dm@test.com", password: "pw123" },
  cra: { email: "cra@test.com", password: "pw123" },
  crc: { email: "crc@test.com", password: "pw123" },
  notApproval: { email: "new@test.com", password: "pw123" },
} as const;
