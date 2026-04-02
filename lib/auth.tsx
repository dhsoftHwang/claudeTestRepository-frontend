"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { Permission } from "@/types";

interface AuthUser {
  id: number;
  email: string;
  name: string;
  permission: Permission;
}

interface AuthContextType {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginAction: (token: string) => AuthUser;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function decodeJwtPayload(token: string): AuthUser {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  const payload = JSON.parse(jsonPayload);
  return {
    id: payload.id ?? payload.sub,
    email: payload.email,
    name: payload.name,
    permission: payload.permission,
  };
}

function setTokenCookie(token: string) {
  document.cookie = `accessToken=${token}; path=/; SameSite=Lax`;
}

function removeTokenCookie() {
  document.cookie =
    "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}

function getInitialAuth(): { user: AuthUser | null; token: string | null } {
  if (typeof window === "undefined") {
    return { user: null, token: null };
  }
  const storedToken = localStorage.getItem("accessToken");
  if (!storedToken) {
    return { user: null, token: null };
  }
  try {
    const decoded = decodeJwtPayload(storedToken);
    return { user: decoded, token: storedToken };
  } catch {
    localStorage.removeItem("accessToken");
    removeTokenCookie();
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(getInitialAuth);
  const [user, setUser] = useState<AuthUser | null>(initial.user);
  const [accessToken, setAccessToken] = useState<string | null>(initial.token);
  const [isLoading] = useState(false);

  const loginAction = useCallback((token: string): AuthUser => {
    const decoded = decodeJwtPayload(token);
    localStorage.setItem("accessToken", token);
    setTokenCookie(token);
    setAccessToken(token);
    setUser(decoded);
    return decoded;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    removeTokenCookie();
    setAccessToken(null);
    setUser(null);
    window.location.href = "/login";
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: !!user,
        isLoading,
        loginAction,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
