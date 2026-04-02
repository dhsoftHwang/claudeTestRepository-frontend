/**
 * Unit tests for components/Navigation.tsx — Navigation component.
 */

import React from "react";
import { render, screen } from "@testing-library/react";

// --- Mocks ---

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

jest.mock("next/link", () => {
  return function MockLink({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  };
});

const mockLogout = jest.fn();
const mockUseAuth = jest.fn();
jest.mock("@/lib/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

import Navigation from "@/components/Navigation";

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Navigation", () => {
  it("unauthenticated: shows login and signup links", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      user: null,
      accessToken: null,
      isLoading: false,
      loginAction: jest.fn(),
      logout: jest.fn(),
    });

    render(<Navigation />);

    expect(screen.getByText("로그인")).toBeInTheDocument();
    expect(screen.getByText("회원가입")).toBeInTheDocument();
    expect(screen.queryByText("로그아웃")).not.toBeInTheDocument();
    expect(screen.queryByText("마이페이지")).not.toBeInTheDocument();
  });

  it('ADMIN: shows "연구자 관리", "마이페이지", logout', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 1, email: "admin@test.com", name: "Admin", permission: "ADMIN" },
      accessToken: "token",
      isLoading: false,
      loginAction: jest.fn(),
      logout: mockLogout,
    });

    render(<Navigation />);

    expect(screen.getByText("연구자 관리")).toBeInTheDocument();
    expect(screen.getByText("마이페이지")).toBeInTheDocument();
    expect(screen.getByText("로그아웃")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    // Should show permission label
    expect(screen.getByText("관리자")).toBeInTheDocument();
    // Should NOT show unauthenticated links
    expect(screen.queryByText("회원가입")).not.toBeInTheDocument();
  });

  it('CRC: shows "마이페이지", logout, NO "연구자 관리"', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 4, email: "crc@test.com", name: "CRC User", permission: "CRC" },
      accessToken: "token",
      isLoading: false,
      loginAction: jest.fn(),
      logout: mockLogout,
    });

    render(<Navigation />);

    expect(screen.getByText("마이페이지")).toBeInTheDocument();
    expect(screen.getByText("로그아웃")).toBeInTheDocument();
    expect(screen.getByText("CRC User")).toBeInTheDocument();
    // CRC should NOT see researcher management link
    expect(screen.queryByText("연구자 관리")).not.toBeInTheDocument();
  });
});
