import type {
  ApiResponse,
  SignupRequest,
  LoginRequest,
  LoginResponse,
  ResearcherSummary,
  Researcher,
  PermissionUpdateRequest,
} from "@/types";

const API_BASE = "";

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data: ApiResponse<T> = await response.json();

  // 401 INVALID_TOKEN 글로벌 처리 — 인증 API(/api/auth/*)는 제외
  if (
    data.status === 401 &&
    !endpoint.startsWith("/api/auth/") &&
    typeof window !== "undefined"
  ) {
    localStorage.removeItem("accessToken");
    document.cookie =
      "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    window.location.href = "/login";
  }

  return data;
}

export async function signup(
  data: SignupRequest
): Promise<ApiResponse<null>> {
  return apiFetch<null>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function login(
  data: LoginRequest
): Promise<ApiResponse<LoginResponse>> {
  return apiFetch<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getResearchers(): Promise<
  ApiResponse<ResearcherSummary[]>
> {
  return apiFetch<ResearcherSummary[]>("/api/researchers");
}

export async function getResearcher(
  id: number
): Promise<ApiResponse<Researcher>> {
  return apiFetch<Researcher>(`/api/researchers/${id}`);
}

export async function deleteResearcher(
  id: number
): Promise<ApiResponse<null>> {
  return apiFetch<null>(`/api/researchers/${id}`, {
    method: "DELETE",
  });
}

export async function deleteMyAccount(): Promise<ApiResponse<null>> {
  return apiFetch<null>("/api/researchers/me", {
    method: "DELETE",
  });
}

export async function updatePermission(
  id: number,
  data: PermissionUpdateRequest
): Promise<ApiResponse<null>> {
  return apiFetch<null>(`/api/researchers/${id}/permission`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
