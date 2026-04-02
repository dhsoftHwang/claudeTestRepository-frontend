/**
 * Unit tests for app/mypage/page.tsx — MyPage component.
 */

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// --- Mocks ---

jest.mock("@/lib/api", () => ({
  deleteMyAccount: jest.fn(),
}));

const mockLogout = jest.fn();
const mockUseAuth = jest.fn();
jest.mock("@/lib/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

import MyPage from "@/app/mypage/page";
import { deleteMyAccount } from "@/lib/api";

const mockedDeleteMyAccount = deleteMyAccount as jest.MockedFunction<typeof deleteMyAccount>;

beforeEach(() => {
  jest.clearAllMocks();
});

function setupUser(permission: string) {
  mockUseAuth.mockReturnValue({
    isAuthenticated: true,
    user: {
      id: 1,
      email: `user@test.com`,
      name: "Test User",
      permission,
    },
    accessToken: "token",
    isLoading: false,
    loginAction: jest.fn(),
    logout: mockLogout,
  });
}

describe("MyPage", () => {
  it("shows user info (email, name, permission)", () => {
    setupUser("DM");
    render(<MyPage />);

    expect(screen.getByText("user@test.com")).toBeInTheDocument();
    expect(screen.getByText("Test User")).toBeInTheDocument();
    // Badge renders PERMISSION_LABELS["DM"] = "DM"
    expect(screen.getByText("DM")).toBeInTheDocument();
  });

  it("ADMIN does NOT see delete button", () => {
    setupUser("ADMIN");
    render(<MyPage />);

    expect(screen.queryByRole("button", { name: "계정 삭제" })).not.toBeInTheDocument();
    // Logout button is still visible
    expect(screen.getByRole("button", { name: "로그아웃" })).toBeInTheDocument();
  });

  it("non-ADMIN sees delete button", () => {
    setupUser("CRA");
    render(<MyPage />);

    expect(screen.getByRole("button", { name: "계정 삭제" })).toBeInTheDocument();
  });

  it("delete button opens modal, confirm calls deleteMyAccount", async () => {
    const user = userEvent.setup();
    setupUser("DM");
    mockedDeleteMyAccount.mockResolvedValueOnce({
      status: 200,
      message: "삭제 성공",
      data: null,
    });

    render(<MyPage />);

    await user.click(screen.getByRole("button", { name: "계정 삭제" }));

    // Modal should appear
    await waitFor(() => {
      expect(
        screen.getByText("계정을 삭제하면 복구할 수 없습니다. 정말 삭제하시겠습니까?")
      ).toBeInTheDocument();
    });

    // Click confirm ("삭제") button in the modal
    await user.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() => {
      expect(mockedDeleteMyAccount).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalled();
    });
  });

  it("logout button calls logout", async () => {
    const user = userEvent.setup();
    setupUser("CRC");

    render(<MyPage />);

    await user.click(screen.getByRole("button", { name: "로그아웃" }));

    expect(mockLogout).toHaveBeenCalled();
  });
});
