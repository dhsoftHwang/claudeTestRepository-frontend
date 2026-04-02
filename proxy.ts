import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("accessToken")?.value;

  let permission: string | null = null;
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      permission = payload.permission;
    } catch {
      /* invalid token — treat as unauthenticated */
    }
  }

  const isAuthenticated = !!permission;
  const publicPaths = ["/login", "/signup"];
  const isPublicPath = publicPaths.includes(pathname);

  // Unauthenticated + protected page → /login
  if (!isAuthenticated && !isPublicPath && pathname !== "/") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Authenticated + public page → main redirect
  if (isAuthenticated && isPublicPath) {
    const mainPage = ["ADMIN", "DM", "CRA"].includes(permission!)
      ? "/researchers"
      : "/mypage";
    return NextResponse.redirect(new URL(mainPage, request.url));
  }

  // CRC/NOT_APPROVAL + /researchers → /mypage
  if (
    isAuthenticated &&
    pathname.startsWith("/researchers") &&
    ["CRC", "NOT_APPROVAL"].includes(permission!)
  ) {
    return NextResponse.redirect(new URL("/mypage", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
