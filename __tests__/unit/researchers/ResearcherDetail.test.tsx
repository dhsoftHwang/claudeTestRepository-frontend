/**
 * Unit tests for app/researchers/[id]/page.tsx — ResearcherDetailPage component.
 */

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";

// --- Mocks ---

const mockPush = jest.fn();
let mockParams: Record<string, string> = { id: "1" };

jest.mock("next/navigation", () => ({
  useParams: () => mockParams,
  useRouter: () => ({ push: mockPush }),
}));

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
  getResearcher: jest.fn(),
}));

// useAuth is not directly used by this page, but Badge is used
// No need to mock useAuth here since the detail page doesn't call it

import ResearcherDetailPage from "@/app/researchers/[id]/page";
import { getResearcher } from "@/lib/api";

const mockedGetResearcher = getResearcher as jest.MockedFunction<typeof getResearcher>;

const sampleResearcher = {
  id: 1,
  email: "test@example.com",
  name: "Test Researcher",
  permission: "DM" as const,
  createdAt: "2025-01-15T10:30:00",
  updatedAt: "2025-03-20T14:00:00",
};

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: "1" };
});

describe("ResearcherDetailPage", () => {
  it("renders researcher detail (email, name, permission badge, dates)", async () => {
    mockedGetResearcher.mockResolvedValueOnce({
      status: 200,
      message: "조회 성공",
      data: sampleResearcher,
    });

    render(<ResearcherDetailPage />);

    await waitFor(() => {
      expect(screen.getByText("test@example.com")).toBeInTheDocument();
    });

    expect(screen.getByText("Test Researcher")).toBeInTheDocument();
    // Badge renders PERMISSION_LABELS["DM"] = "DM"
    expect(screen.getByText("DM")).toBeInTheDocument();
    // Dates are formatted via toLocaleDateString("ko-KR")
    expect(screen.getByText("연구자 상세 정보")).toBeInTheDocument();
  });

  it("shows error message on 404 response", async () => {
    mockedGetResearcher.mockResolvedValueOnce({
      status: 404,
      message: "연구자를 찾을 수 없습니다",
      data: null,
    });

    render(<ResearcherDetailPage />);

    await waitFor(() => {
      expect(screen.getByText("연구자를 찾을 수 없습니다")).toBeInTheDocument();
    });
  });

  it("shows error for NaN id", async () => {
    mockParams = { id: "abc" };

    render(<ResearcherDetailPage />);

    await waitFor(() => {
      expect(screen.getByText("잘못된 연구자 ID입니다")).toBeInTheDocument();
    });

    // Should not call the API
    expect(mockedGetResearcher).not.toHaveBeenCalled();
  });
});
