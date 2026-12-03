import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  const isAuthRoute = pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");
  const isApiAuth = pathname.startsWith("/api/auth");

  if (!sessionCookie && !isAuthRoute && !isApiAuth) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/analyzer/:path*",
    "/ats-checker/:path*",
    "/matcher/:path*",
    "/resume-builder/:path*",
    "/settings/:path*",
    "/sign-in",
    "/sign-up",
  ],
};
