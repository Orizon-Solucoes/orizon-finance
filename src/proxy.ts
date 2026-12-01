import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path.startsWith("/api/") || path.startsWith("/login")) return NextResponse.next();
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!verifySessionToken(token)) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/((?!.*\\.).*)"] };
