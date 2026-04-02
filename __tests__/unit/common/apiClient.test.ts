/**
 * Unit tests for lib/api.ts — API client functions.
 */

import { createFakeJwt, ADMIN_PAYLOAD } from "../helpers";

const mockFetch = jest.fn();
global.fetch = mockFetch;

// api.ts uses window.location.href = "/login" for 401 redirect.
// In jsdom, we can't easily spy on href assignment, so we just verify
// the token removal and response behavior.

beforeEach(() => {
  mockFetch.mockReset();
  localStorage.clear();
  document.cookie =
    "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
});

import {
  signup,
  login,
  getResearchers,
  getResearcher,
  deleteResearcher,
  deleteMyAccount,
  updatePermission,
} from "@/lib/api";

function mockJsonResponse(body: unknown) {
  mockFetch.mockResolvedValueOnce({
    json: () => Promise.resolve(body),
  });
}

describe("lib/api — Token auto-attach", () => {
  it("attaches Authorization header when accessToken is in localStorage", async () => {
    const token = createFakeJwt(ADMIN_PAYLOAD);
    localStorage.setItem("accessToken", token);
    mockJsonResponse({ status: 200, message: "ok", data: [] });

    await getResearchers();

    const callHeaders = mockFetch.mock.calls[0][1].headers;
    expect(callHeaders["Authorization"]).toBe(`Bearer ${token}`);
  });

  it("does NOT attach Authorization header when no token in localStorage", async () => {
    mockJsonResponse({ status: 200, message: "ok", data: null });

    await signup({ email: "a@b.com", password: "pw", name: "Test" });

    const callHeaders = mockFetch.mock.calls[0][1].headers;
    expect(callHeaders["Authorization"]).toBeUndefined();
  });
});

describe("lib/api — 401 global handler", () => {
  it("removes token on 401 for non-auth endpoints", async () => {
    localStorage.setItem("accessToken", "some-token");
    mockJsonResponse({
      status: 401,
      message: "유효하지 않은 토큰입니다",
      data: null,
    });

    // window.location.href assignment will throw in jsdom, catch it
    try {
      await getResearchers();
    } catch {
      // ignore navigation error
    }

    expect(localStorage.getItem("accessToken")).toBeNull();
  });

  it("does NOT remove token for /api/auth/login endpoint on 401", async () => {
    localStorage.setItem("accessToken", "some-token");
    mockJsonResponse({
      status: 401,
      message: "이메일 또는 비밀번호가 올바르지 않습니다",
      data: null,
    });

    const res = await login({ email: "bad@test.com", password: "wrong" });

    expect(localStorage.getItem("accessToken")).toBe("some-token");
    expect(res.status).toBe(401);
  });

  it("does NOT remove token for /api/auth/signup endpoint on 401", async () => {
    localStorage.setItem("accessToken", "some-token");
    mockJsonResponse({ status: 401, message: "error", data: null });

    await signup({ email: "a@b.com", password: "pw", name: "Test" });

    expect(localStorage.getItem("accessToken")).toBe("some-token");
  });
});

describe("lib/api — API endpoints", () => {
  it("signup calls POST /api/auth/signup", async () => {
    mockJsonResponse({ status: 201, message: "ok", data: null });
    await signup({ email: "a@b.com", password: "pw", name: "Name" });
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/auth/signup",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("login calls POST /api/auth/login", async () => {
    mockJsonResponse({
      status: 200,
      message: "ok",
      data: { accessToken: "tok" },
    });
    await login({ email: "a@b.com", password: "pw" });
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/auth/login",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("getResearchers calls GET /api/researchers", async () => {
    mockJsonResponse({ status: 200, message: "ok", data: [] });
    await getResearchers();
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/researchers",
      expect.any(Object)
    );
  });

  it("getResearcher calls GET /api/researchers/{id}", async () => {
    mockJsonResponse({ status: 200, message: "ok", data: {} });
    await getResearcher(42);
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/researchers/42",
      expect.any(Object)
    );
  });

  it("deleteResearcher calls DELETE /api/researchers/{id}", async () => {
    mockJsonResponse({ status: 200, message: "ok", data: null });
    await deleteResearcher(7);
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/researchers/7",
      expect.objectContaining({ method: "DELETE" })
    );
  });

  it("deleteMyAccount calls DELETE /api/researchers/me", async () => {
    mockJsonResponse({ status: 200, message: "ok", data: null });
    await deleteMyAccount();
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/researchers/me",
      expect.objectContaining({ method: "DELETE" })
    );
  });

  it("updatePermission calls PATCH /api/researchers/{id}/permission", async () => {
    mockJsonResponse({ status: 200, message: "ok", data: null });
    await updatePermission(3, { permission: "DM" });
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8080/api/researchers/3/permission",
      expect.objectContaining({ method: "PATCH" })
    );
  });
});
