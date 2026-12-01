import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path.startsWith("/api/") || path.startsWith("/login")) return NextResponse.next();
  const session = req.cookies.get("better-auth.session_token") || req.cookies.get("__Secure-better-auth.session_token");
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/((?!.*\\.).*)"] };
