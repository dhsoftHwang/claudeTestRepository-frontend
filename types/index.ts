export type Permission = "ADMIN" | "DM" | "CRA" | "CRC" | "NOT_APPROVAL";

export interface ResearcherSummary {
  id: number;
  name: string;
  permission: Permission;
}

export interface Researcher {
  id: number;
  email: string;
  name: string;
  permission: Permission;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T | null;
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
}

export interface PermissionUpdateRequest {
  permission: Permission;
}

export const PERMISSION_LABELS: Record<Permission, string> = {
  ADMIN: "관리자",
  DM: "DM",
  CRA: "CRA",
  CRC: "CRC",
  NOT_APPROVAL: "승인대기",
};

export function getMainRoute(permission: Permission): string {
  return ["ADMIN", "DM", "CRA"].includes(permission)
    ? "/researchers"
    : "/mypage";
}
