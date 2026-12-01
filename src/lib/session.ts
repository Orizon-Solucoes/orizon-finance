import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "orizon_finance_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function signingKey() {
  const secret = process.env.AUTH_SECRET || process.env.DB_PASSWORD;
  if (!secret) throw new Error("A autenticação precisa de DB_PASSWORD ou AUTH_SECRET.");
  return createHash("sha256").update("orizon-finance-session-v1:").update(secret).digest();
}

export function createSessionToken(username: string) {
  const payload = Buffer.from(JSON.stringify({
    username,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    nonce: randomBytes(16).toString("hex"),
  })).toString("base64url");
  const signature = createHmac("sha256", signingKey()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token) return false;
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return false;
    const expected = createHmac("sha256", signingKey()).update(payload).digest();
    const received = Buffer.from(signature, "base64url");
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      username?: string; expiresAt?: number;
    };
    return typeof data.username === "string" && !!data.username &&
      typeof data.expiresAt === "number" && data.expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_SECONDS,
};
