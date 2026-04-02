/**
 * Unit tests for app/login/page.tsx — LoginPage component.
 */

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createFakeJwt, ADMIN_PAYLOAD, CRC_PAYLOAD } from "../helpers";

// --- Mocks ---

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

jest.mock("@/lib/api", () => ({
  login: jest.fn(),
}));

const mockLoginAction = jest.fn();
const mockUseAuth = jest.fn();
jest.mock("@/lib/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

import LoginPage from "@/app/login/page";
import { login } from "@/lib/api";
const mockedLogin = login as jest.MockedFunction<typeof login>;

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAuth.mockReturnValue({
    isAuthenticated: false,
    user: null,
    accessToken: null,
    isLoading: false,
    loginAction: mockLoginAction,
    logout: jest.fn(),
  });
});

describe("LoginPage", () => {
  it("renders form with email and password inputs", () => {
    render(<LoginPage />);

    expect(screen.getByPlaceholderText("이메일을 입력하세요")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("비밀번호를 입력하세요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "로그인" })).toBeInTheDocument();
  });

  it("shows required field errors for empty fields", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(screen.getByText("이메일을 입력하세요")).toBeInTheDocument();
    expect(screen.getByText("비밀번호를 입력하세요")).toBeInTheDocument();
    expect(mockedLogin).not.toHaveBeenCalled();
  });

  it("calls login API and loginAction on success, redirects ADMIN to /researchers", async () => {
    const user = userEvent.setup();
    const token = createFakeJwt(ADMIN_PAYLOAD);

    mockedLogin.mockResolvedValueOnce({
      status: 200,
      message: "로그인 성공",
      data: { accessToken: token },
    });
    mockLoginAction.mockReturnValueOnce({
      id: ADMIN_PAYLOAD.id,
      email: ADMIN_PAYLOAD.email,
      name: ADMIN_PAYLOAD.name,
      permission: ADMIN_PAYLOAD.permission,
    });

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "admin@test.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "password");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    await waitFor(() => {
      expect(mockedLogin).toHaveBeenCalledWith({
        email: "admin@test.com",
        password: "password",
      });
    });

    await waitFor(() => {
      expect(mockLoginAction).toHaveBeenCalledWith(token);
      expect(mockPush).toHaveBeenCalledWith("/researchers");
    });
  });

  it("redirects CRC to /mypage after login", async () => {
    const user = userEvent.setup();
    const token = createFakeJwt(CRC_PAYLOAD);

    mockedLogin.mockResolvedValueOnce({
      status: 200,
      message: "로그인 성공",
      data: { accessToken: token },
    });
    mockLoginAction.mockReturnValueOnce({
      id: CRC_PAYLOAD.id,
      email: CRC_PAYLOAD.email,
      name: CRC_PAYLOAD.name,
      permission: CRC_PAYLOAD.permission,
    });

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "crc@test.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "password");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/mypage");
    });
  });

  it('shows "이메일 또는 비밀번호가 올바르지 않습니다" on 401', async () => {
    const user = userEvent.setup();
    mockedLogin.mockResolvedValueOnce({
      status: 401,
      message: "이메일 또는 비밀번호가 올바르지 않습니다",
      data: null,
    });

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "bad@test.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "wrong");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    await waitFor(() => {
      expect(
        screen.getByText("이메일 또는 비밀번호가 올바르지 않습니다")
      ).toBeInTheDocument();
    });
  });

  it("disables button during submission", async () => {
    const user = userEvent.setup();
    mockedLogin.mockReturnValueOnce(new Promise(() => {}));

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("이메일을 입력하세요"), "test@test.com");
    await user.type(screen.getByPlaceholderText("비밀번호를 입력하세요"), "pw");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    await waitFor(() => {
      const button = screen.getByRole("button", { name: "처리 중..." });
      expect(button).toBeDisabled();
    });
  });

  it("redirects authenticated users based on permission", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 4, email: "crc@test.com", name: "CRC User", permission: "CRC" },
      accessToken: "token",
      isLoading: false,
      loginAction: mockLoginAction,
      logout: jest.fn(),
    });

    render(<LoginPage />);

    expect(mockReplace).toHaveBeenCalledWith("/mypage");
  });
});
