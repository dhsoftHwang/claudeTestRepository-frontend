/**
 * Unit tests for app/signup/page.tsx — SignupPage component.
 */

import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createFakeJwt, ADMIN_PAYLOAD } from "../helpers";

// --- Mocks ---

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

jest.mock("@/lib/api", () => ({
  signup: jest.fn(),
}));

const mockUseAuth = jest.fn();
jest.mock("@/lib/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

import SignupPage from "@/app/signup/page";
import { signup } from "@/lib/api";
const mockedSignup = signup as jest.MockedFunction<typeof signup>;

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({
    isAuthenticated: false,
    user: null,
    accessToken: null,
    isLoading: false,
    loginAction: jest.fn(),
    logout: jest.fn(),
  });
});

describe("SignupPage", () => {
  it("renders form with email, password, name inputs and submit button", () => {
    render(<SignupPage />);

    expect(screen.getByPlaceholderText("이메일을 입력하세요")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("비밀번호를 입력하세요")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("이름을 입력하세요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "회원가입" })).toBeInTheDocument();
  });

  it("shows email validation error for invalid email format", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    // type="email" in jsdom may sanitize input. Use clear + type with a value
    // that passes jsdom but fails our regex: "a@b" (no TLD)
    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "a@b");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "password123");
    await user.type(screen.getByPlaceholderText("이름을 입력하세요"), "Test");
    await user.click(screen.getByRole("button", { name: "회원가입" }));

    expect(screen.getByText("올바른 이메일 형식을 입력하세요")).toBeInTheDocument();
    expect(mockedSignup).not.toHaveBeenCalled();
  });

  it("shows required field errors for empty fields", async () => {
    const user = userEvent.setup();
    render(<SignupPage />);

    await user.click(screen.getByRole("button", { name: "회원가입" }));

    expect(screen.getByText("이메일을 입력하세요")).toBeInTheDocument();
    expect(screen.getByText("비밀번호를 입력하세요")).toBeInTheDocument();
    expect(screen.getByText("이름을 입력하세요")).toBeInTheDocument();
    expect(mockedSignup).not.toHaveBeenCalled();
  });

  it("calls signup API on valid submit", async () => {
    const user = userEvent.setup();
    mockedSignup.mockResolvedValueOnce({
      status: 201,
      message: "회원가입이 완료되었습니다",
      data: null,
    });

    render(<SignupPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "test@example.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "password123");
    await user.type(screen.getByPlaceholderText("이름을 입력하세요"), "Test User");
    await user.click(screen.getByRole("button", { name: "회원가입" }));

    await waitFor(() => {
      expect(mockedSignup).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
        name: "Test User",
      });
    });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  it('shows "이미 사용 중인 이메일입니다" on 409', async () => {
    const user = userEvent.setup();
    mockedSignup.mockResolvedValueOnce({
      status: 409,
      message: "이미 사용 중인 이메일입니다",
      data: null,
    });

    render(<SignupPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "dup@example.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "password123");
    await user.type(screen.getByPlaceholderText("이름을 입력하세요"), "Name");
    await user.click(screen.getByRole("button", { name: "회원가입" }));

    await waitFor(() => {
      expect(screen.getByText("이미 사용 중인 이메일입니다")).toBeInTheDocument();
    });
  });

  it("disables button during submission", async () => {
    const user = userEvent.setup();
    // Never resolve to keep the loading state
    mockedSignup.mockReturnValueOnce(new Promise(() => {}));

    render(<SignupPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "test@example.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "pw");
    await user.type(screen.getByPlaceholderText("이름을 입력하세요"), "Name");
    await user.click(screen.getByRole("button", { name: "회원가입" }));

    // Button shows loading text and is disabled
    await waitFor(() => {
      const button = screen.getByRole("button", { name: "처리 중..." });
      expect(button).toBeDisabled();
    });
  });

  it("redirects authenticated users to their main route", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 1, email: "admin@test.com", name: "Admin", permission: "ADMIN" },
      accessToken: "token",
      isLoading: false,
      loginAction: jest.fn(),
      logout: jest.fn(),
    });

    render(<SignupPage />);

    expect(mockReplace).toHaveBeenCalledWith("/researchers");
  });
});
