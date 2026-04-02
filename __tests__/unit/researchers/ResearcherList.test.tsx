/**
 * Unit tests for app/researchers/page.tsx — ResearchersPage component.
 */

import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// --- Mocks ---

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

// next/link renders as a plain <a>
jest.mock("next/link", () => {
  return function MockLink({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  };
});

jest.mock("@/lib/api", () => ({
  getResearchers: jest.fn(),
  deleteResearcher: jest.fn(),
  updatePermission: jest.fn(),
}));

const mockUseAuth = jest.fn();
jest.mock("@/lib/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

import ResearchersPage from "@/app/researchers/page";
import { getResearchers, deleteResearcher, updatePermission } from "@/lib/api";

const mockedGetResearchers = getResearchers as jest.MockedFunction<typeof getResearchers>;
const mockedDeleteResearcher = deleteResearcher as jest.MockedFunction<typeof deleteResearcher>;
const mockedUpdatePermission = updatePermission as jest.MockedFunction<typeof updatePermission>;

const sampleResearchers = [
  { id: 1, name: "Admin User", permission: "ADMIN" as const },
  { id: 2, name: "DM User", permission: "DM" as const },
  { id: 3, name: "CRA User", permission: "CRA" as const },
  { id: 4, name: "CRC User", permission: "CRC" as const },
];

function setupAdmin() {
  mockUseAuth.mockReturnValue({
    isAuthenticated: true,
    user: { id: 1, email: "admin@test.com", name: "Admin User", permission: "ADMIN" },
    accessToken: "token",
    isLoading: false,
    loginAction: jest.fn(),
    logout: jest.fn(),
  });
}

function setupDM() {
  mockUseAuth.mockReturnValue({
    isAuthenticated: true,
    user: { id: 2, email: "dm@test.com", name: "DM User", permission: "DM" },
    accessToken: "token",
    isLoading: false,
    loginAction: jest.fn(),
    logout: jest.fn(),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("ResearchersPage", () => {
  it("renders researcher table with data from API", async () => {
    setupAdmin();
    mockedGetResearchers.mockResolvedValueOnce({
      status: 200,
      message: "조회 성공",
      data: sampleResearchers,
    });

    render(<ResearchersPage />);

    await waitFor(() => {
      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });

    expect(screen.getByText("DM User")).toBeInTheDocument();
    expect(screen.getByText("CRA User")).toBeInTheDocument();
    expect(screen.getByText("CRC User")).toBeInTheDocument();
  });

  it("ADMIN sees management column with permission dropdowns and delete buttons", async () => {
    setupAdmin();
    mockedGetResearchers.mockResolvedValueOnce({
      status: 200,
      message: "조회 성공",
      data: sampleResearchers,
    });

    render(<ResearchersPage />);

    await waitFor(() => {
      expect(screen.getByText("관리")).toBeInTheDocument();
    });

    // There should be select dropdowns (one per researcher)
    const selects = screen.getAllByRole("combobox");
    expect(selects.length).toBe(sampleResearchers.length);

    // Delete buttons should exist for non-self researchers
    const deleteButtons = screen.getAllByRole("button", { name: "삭제" });
    // ADMIN's own row (id=1) should NOT have a delete button, so 3 buttons
    expect(deleteButtons.length).toBe(3);
  });

  it("DM/CRA do NOT see management column", async () => {
    setupDM();
    mockedGetResearchers.mockResolvedValueOnce({
      status: 200,
      message: "조회 성공",
      data: [
        { id: 2, name: "DM User", permission: "DM" as const },
        { id: 3, name: "CRA User", permission: "CRA" as const },
      ],
    });

    render(<ResearchersPage />);

    await waitFor(() => {
      expect(screen.getByText("DM User")).toBeInTheDocument();
    });

    expect(screen.queryByText("관리")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "삭제" })).not.toBeInTheDocument();
  });

  it("ADMIN's own row has no delete button", async () => {
    setupAdmin();
    mockedGetResearchers.mockResolvedValueOnce({
      status: 200,
      message: "조회 성공",
      data: [
        { id: 1, name: "Admin User", permission: "ADMIN" as const },
      ],
    });

    render(<ResearchersPage />);

    await waitFor(() => {
      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });

    // Management column exists but no delete button for self
    expect(screen.getByText("관리")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "삭제" })).not.toBeInTheDocument();
  });

  it('shows "연구자가 없습니다" when list is empty', async () => {
    setupAdmin();
    mockedGetResearchers.mockResolvedValueOnce({
      status: 200,
      message: "조회 성공",
      data: [],
    });

    render(<ResearchersPage />);

    await waitFor(() => {
      expect(screen.getByText("연구자가 없습니다")).toBeInTheDocument();
    });
  });

  it("shows loading state", () => {
    setupAdmin();
    // Never resolve to keep loading
    mockedGetResearchers.mockReturnValueOnce(new Promise(() => {}));

    render(<ResearchersPage />);

    expect(screen.getByText("로딩 중...")).toBeInTheDocument();
  });
});
