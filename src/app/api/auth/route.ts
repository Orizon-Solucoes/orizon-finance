import { NextRequest, NextResponse } from "next/server";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { createSessionToken, getSessionExpiry, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

async function ensureAuthTable() {
  // A tabela app_auth já é criada manualmente no TiDB.
  // A aplicação não precisa de permissão CREATE TABLE.
  await db().execute("INSERT IGNORE INTO app_auth (id, username, password_hash, salt) VALUES (1, '', '', '')");
}

function diagnosticCode(error: unknown): string {
  const err = error as { code?: string; message?: string };
  if (err.code) return err.code;
  if (err.message?.includes("DB_NAME")) return "DB_NAME_CONFIG";
  if (err.message?.includes("DB_HOST") || err.message?.includes("DB_USER") || err.message?.includes("DB_PASSWORD")) return "DB_ENV_MISSING";
  return "UNKNOWN_DB_ERROR";
}

function validUsername(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9._-]{3,30}$/.test(value.trim());
}

function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 10 && value.length <= 128;
}

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}

function setSession(response: NextResponse, username: string) {
  const expiresAt = getSessionExpiry();
  response.cookies.set(SESSION_COOKIE, createSessionToken(username, expiresAt), sessionCookieOptions(expiresAt));
  return response;
}

export async function GET() {
  try {
    await ensureAuthTable();
    const [rows] = await db().execute<any[]>("SELECT username FROM app_auth WHERE id=1");
    return NextResponse.json(
      { setupRequired: !rows[0]?.username },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Auth status error:", error);
    return NextResponse.json(
      { error: "Falha ao consultar o banco.", code: diagnosticCode(error) },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(req: NextRequest) {
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 4096) {
    return NextResponse.json({ error: "Requisição muito grande." }, { status: 413, headers: { "Cache-Control": "no-store" } });
  }
  if (!req.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Formato de requisição inválido." }, { status: 415, headers: { "Cache-Control": "no-store" } });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    await ensureAuthTable();
    const data = body as Record<string, unknown>;
    const username = typeof data.username === "string" ? data.username.trim().toLowerCase() : "";
    const password = data.password;

    if (!validUsername(username) || !validPassword(password)) {
      return NextResponse.json({ error: "Informe um usuário válido e uma senha com pelo menos 10 caracteres." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    }

    if (data.mode === "setup") {
      const expectedSecret = process.env.INITIAL_SETUP_SECRET;
      const suppliedSecret = typeof data.setupSecret === "string" ? data.setupSecret : "";
      if (!expectedSecret || suppliedSecret.length !== expectedSecret.length ||
          !timingSafeEqual(Buffer.from(suppliedSecret), Buffer.from(expectedSecret))) {
        return NextResponse.json({ error: "Chave de ativação inválida ou não configurada." }, { status: 403, headers: { "Cache-Control": "no-store" } });
      }

      const connection = await db().getConnection();
      try {
        await connection.beginTransaction();
        const [rows] = await connection.execute<any[]>("SELECT username FROM app_auth WHERE id=1 FOR UPDATE");
        if (rows[0]?.username) {
          await connection.rollback();
          return NextResponse.json({ error: "O acesso inicial já foi configurado. Entre com seu usuário e senha." }, { status: 409, headers: { "Cache-Control": "no-store" } });
        }
        const salt = randomBytes(16).toString("hex");
        const hash = scryptSync(password, salt, 64).toString("hex");
        await connection.execute(
          "UPDATE app_auth SET username=?, password_hash=?, salt=? WHERE id=1",
          [username, hash, salt]
        );
        await connection.commit();
        return setSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }), username);
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }

    const connection = await db().getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute<any[]>(
        "SELECT username, password_hash, salt, failed_attempts, locked_until, (locked_until > UTC_TIMESTAMP()) AS is_locked FROM app_auth WHERE id=1 FOR UPDATE"
      );
      const account = rows[0];

      if (!account?.username || !account?.password_hash || !account?.salt ||
          String(account.username) !== username) {
        await connection.commit();
        return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      }
      if (Number(account.is_locked) === 1) {
        await connection.rollback();
        return NextResponse.json({ error: "Muitas tentativas. Aguarde 15 minutos antes de tentar novamente." }, { status: 429, headers: { "Cache-Control": "no-store" } });
      }

      const actual = scryptSync(password, String(account.salt), 64);
      const expected = Buffer.from(String(account.password_hash), "hex");
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
        await connection.execute(
          "UPDATE app_auth SET locked_until=IF(failed_attempts>=4,DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE),NULL), failed_attempts=LEAST(failed_attempts+1,5) WHERE id=1"
        );
        await connection.commit();
        return NextResponse.json({ error: "Usuário ou senha inválidos." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      }

      await connection.execute("UPDATE app_auth SET failed_attempts=0, locked_until=NULL WHERE id=1");
      await connection.commit();
      return setSession(NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }), username);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Auth login error:", error);
    return NextResponse.json(
      { error: "Falha ao autenticar.", code: diagnosticCode(error) },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 0, expires: new Date(0),
  });
  return response;
}
