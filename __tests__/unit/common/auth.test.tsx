/**
 * Unit tests for lib/auth.tsx — AuthProvider, useAuth, loginAction, logout.
 */

import React from "react";
import { render, act } from "@testing-library/react";
import { createFakeJwt, ADMIN_PAYLOAD, DM_PAYLOAD } from "../helpers";

beforeEach(() => {
  localStorage.clear();
  document.cookie =
    "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
});

import { AuthProvider, useAuth } from "@/lib/auth";

function AuthConsumer({
  onRender,
}: {
  onRender: (ctx: ReturnType<typeof useAuth>) => void;
}) {
  const ctx = useAuth();
  onRender(ctx);
  return (
    <div>
      <span data-testid="user-name">{ctx.user?.name ?? "none"}</span>
      <span data-testid="is-auth">{String(ctx.isAuthenticated)}</span>
    </div>
  );
}

describe("lib/auth — getInitialAuth", () => {
  it("restores user from localStorage token on mount", () => {
    const token = createFakeJwt(DM_PAYLOAD);
    localStorage.setItem("accessToken", token);

    let captured: ReturnType<typeof useAuth> | null = null;
    render(
      <AuthProvider>
        <AuthConsumer onRender={(ctx) => (captured = ctx)} />
      </AuthProvider>
    );

    expect(captured!.user).toEqual(
      expect.objectContaining({
        id: DM_PAYLOAD.id,
        email: DM_PAYLOAD.email,
        name: DM_PAYLOAD.name,
        permission: DM_PAYLOAD.permission,
      })
    );
    expect(captured!.isAuthenticated).toBe(true);
    expect(captured!.accessToken).toBe(token);
  });

  it("returns null when no token in localStorage", () => {
    let captured: ReturnType<typeof useAuth> | null = null;
    render(
      <AuthProvider>
        <AuthConsumer onRender={(ctx) => (captured = ctx)} />
      </AuthProvider>
    );

    expect(captured!.user).toBeNull();
    expect(captured!.isAuthenticated).toBe(false);
    expect(captured!.accessToken).toBeNull();
  });

  it("clears invalid token from localStorage", () => {
    localStorage.setItem("accessToken", "not-a-valid-jwt");

    let captured: ReturnType<typeof useAuth> | null = null;
    render(
      <AuthProvider>
        <AuthConsumer onRender={(ctx) => (captured = ctx)} />
      </AuthProvider>
    );

    expect(captured!.user).toBeNull();
    expect(captured!.isAuthenticated).toBe(false);
    expect(localStorage.getItem("accessToken")).toBeNull();
  });
});

describe("lib/auth — loginAction", () => {
  it("stores token in localStorage and cookie, returns decoded user", () => {
    const token = createFakeJwt(ADMIN_PAYLOAD);

    let captured: ReturnType<typeof useAuth> | null = null;
    render(
      <AuthProvider>
        <AuthConsumer onRender={(ctx) => (captured = ctx)} />
      </AuthProvider>
    );

    let decoded: unknown;
    act(() => {
      decoded = captured!.loginAction(token);
    });

    expect(decoded).toEqual(
      expect.objectContaining({
        id: ADMIN_PAYLOAD.id,
        email: ADMIN_PAYLOAD.email,
        name: ADMIN_PAYLOAD.name,
        permission: ADMIN_PAYLOAD.permission,
      })
    );
    expect(localStorage.getItem("accessToken")).toBe(token);
    expect(document.cookie).toContain("accessToken=");
  });
});

describe("lib/auth — logout", () => {
  it("removes token from localStorage", () => {
    const token = createFakeJwt(DM_PAYLOAD);
    localStorage.setItem("accessToken", token);

    let captured: ReturnType<typeof useAuth> | null = null;
    render(
      <AuthProvider>
        <AuthConsumer onRender={(ctx) => (captured = ctx)} />
      </AuthProvider>
    );

    // logout() calls window.location.href = "/login" which may throw in jsdom
    try {
      act(() => {
        captured!.logout();
      });
    } catch {
      // ignore navigation error in jsdom
    }

    expect(localStorage.getItem("accessToken")).toBeNull();
  });
});

describe("lib/auth — useAuth outside provider", () => {
  it("throws when used outside AuthProvider", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});

    function BadComponent() {
      useAuth();
      return null;
    }

    expect(() => render(<BadComponent />)).toThrow(
      "useAuth must be used within an AuthProvider"
    );

    spy.mockRestore();
  });
});
