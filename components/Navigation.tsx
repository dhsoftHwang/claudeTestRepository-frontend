"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { PERMISSION_LABELS } from "@/types";

export default function Navigation() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const pathname = usePathname();

  if (isLoading) return null;

  function linkClass(href: string) {
    const isActive = pathname === href || pathname.startsWith(href + "/");
    return isActive
      ? "text-text-primary font-medium"
      : "text-text-description hover:text-text-primary transition-colors";
  }

  return (
    <nav className="bg-bg-card border-b border-border">
      <div className="max-w-screen-xl mx-auto px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-text-primary font-semibold text-sm">
            Researcher Module
          </Link>

          {isAuthenticated && (
            <div className="flex items-center gap-4">
              {(user?.permission === "ADMIN" ||
                user?.permission === "DM" ||
                user?.permission === "CRA") && (
                <Link href="/researchers" className={`text-sm ${linkClass("/researchers")}`}>
                  연구자 관리
                </Link>
              )}
              <Link href="/mypage" className={`text-sm ${linkClass("/mypage")}`}>
                마이페이지
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {isAuthenticated && user ? (
            <>
              <div className="flex items-center gap-2">
                <span className="text-sm text-text-secondary">{user.name}</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-bg-muted text-text-secondary">
                  {PERMISSION_LABELS[user.permission]}
                </span>
              </div>
              <button
                onClick={logout}
                className="text-sm text-text-description hover:text-text-primary transition-colors"
              >
                로그아웃
              </button>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Link href="/login" className={`text-sm ${linkClass("/login")}`}>
                로그인
              </Link>
              <Link href="/signup" className={`text-sm ${linkClass("/signup")}`}>
                회원가입
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
