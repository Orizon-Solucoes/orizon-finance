import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/session";
import { db } from "@/lib/db";
import { getColumns, getRows, getRelations, isResource, safeValue } from "@/lib/finance";

async function authorized(req: NextRequest) {
  return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}
const quote = (value: string) => String.fromCharCode(96) + value + String.fromCharCode(96);

export async function GET(req: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { resource } = await params;
  if (!isResource(resource)) return NextResponse.json({ error: "Recurso inválido" }, { status: 404 });
  try {
    if (req.nextUrl.searchParams.get("rowsOnly") === "1") {
      const rows = await getRows(resource);
      return NextResponse.json({ rows });
    }
    const [columns, rows, relations] = await Promise.all([getColumns(resource), getRows(resource), getRelations(resource)]);
    return NextResponse.json({ columns, rows, relations });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Não foi possível consultar os dados." }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { resource } = await params;
  if (!isResource(resource)) return NextResponse.json({ error: "Recurso inválido" }, { status: 404 });
  try {
    const body = await req.json();
    const columns = await getColumns(resource);
    const fields = columns.filter((c) => c.name in body && !c.extra.includes("auto_increment") &&
      !(body[c.name] === "" && c.default !== null)).map((c) => c.name);
    if (!fields.length) return NextResponse.json({ error: "Informe ao menos um campo." }, { status: 400 });
    const sql = `INSERT INTO ${quote(resource)} (${fields.map(quote).join(",")}) VALUES (${fields.map(() => "?").join(",")})`;
    const [result] = await db().execute(sql, fields.map((field) => safeValue(body[field])) as never[]);
    return NextResponse.json({ ok: true, id: (result as { insertId: number }).insertId });
  } catch (error) {
    console.error("Finance resource POST failed:", error);
    return NextResponse.json({ error: "Não foi possível salvar. Confira os campos obrigatórios e os relacionamentos selecionados." }, { status: 400 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { resource } = await params;
  if (!isResource(resource)) return NextResponse.json({ error: "Recurso inválido" }, { status: 404 });
  try {
    const body = await req.json();
    const columns = await getColumns(resource);
    const pk = columns.find((c) => c.key === "PRI");
    if (!pk || body[pk.name] === undefined) return NextResponse.json({ error: "Identificador inválido" }, { status: 400 });
    const fields = columns.filter((c) => c.name in body && c.name !== pk.name && !c.extra.includes("auto_increment") &&
      !(body[c.name] === "" && c.default !== null)).map((c) => c.name);
    if (!fields.length) return NextResponse.json({ ok: true });
    const sql = `UPDATE ${quote(resource)} SET ${fields.map((f) => `${quote(f)}=?`).join(",")} WHERE ${quote(pk.name)}=?`;
    await db().execute(sql, [...fields.map((field) => safeValue(body[field])), body[pk.name]] as never[]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Falha ao atualizar registro." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { resource } = await params;
  if (!isResource(resource)) return NextResponse.json({ error: "Recurso inválido" }, { status: 404 });
  try {
    const id = req.nextUrl.searchParams.get("id");
    const columns = await getColumns(resource);
    const pk = columns.find((c) => c.key === "PRI");
    if (!id || !pk) return NextResponse.json({ error: "Identificador inválido" }, { status: 400 });
    await db().execute(`DELETE FROM ${quote(resource)} WHERE ${quote(pk.name)}=?`, [id]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Não foi possível excluir o registro." }, { status: 400 });
  }
}
