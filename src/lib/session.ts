import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "orizon_finance_session";
const TIME_ZONE = "America/Sao_Paulo";

function nextBrazilianMidnight(): number {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const nextDayUtc = Date.UTC(part("year"), part("month") - 1, part("day") + 1);

  const offsetLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
  }).formatToParts(new Date(nextDayUtc - 1000)).find((item) => item.type === "timeZoneName")?.value || "GMT-03:00";
  const match = offsetLabel.match(/GMT([+-])(\d{2}):(\d{2})/);
  const offsetMinutes = match ? (match[1] === "+" ? 1 : -1) * (Number(match[2]) * 60 + Number(match[3])) : -180;
  return Math.floor((nextDayUtc - offsetMinutes * 60_000) / 1000);
}

function signingKey() {
  const secret = process.env.AUTH_SECRET || process.env.DB_PASSWORD;
  if (!secret) throw new Error("A autenticação precisa de DB_PASSWORD ou AUTH_SECRET.");
  return createHash("sha256").update("orizon-finance-session-v1:").update(secret).digest();
}

export function createSessionToken(username: string, expiresAt = nextBrazilianMidnight()) {
  const payload = Buffer.from(JSON.stringify({
    username,
    expiresAt,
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

export function sessionCookieOptions(expiresAt: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, expiresAt - Math.floor(Date.now() / 1000)),
    expires: new Date(expiresAt * 1000),
  };
}
