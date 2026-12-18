import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import type { RowDataPacket } from "mysql2/promise";

async function authorized(req: NextRequest) {
  return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}

async function ensureTable() {
  await db().execute(`
    CREATE TABLE IF NOT EXISTS salary_history_entries (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      competence_month CHAR(7) NOT NULL,
      kind VARCHAR(20) NOT NULL,
      company VARCHAR(120) NULL,
      description VARCHAR(180) NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      notes TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_salary_history_month (competence_month),
      KEY idx_salary_history_kind (kind)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}


async function migrateLegacySalaryData() {
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    const [countRows] = await connection.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM salary_history_entries",
    );
    if (Number(countRows[0]?.total || 0) > 0) {
      await connection.commit();
      return;
    }

    const [closings] = await connection.execute<RowDataPacket[]>(
      "SELECT id, month, fixed_total, variable_total, details FROM monthly_income_closings ORDER BY month",
    );
    const [fixedRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id, description, category, amount, active FROM fixed_income ORDER BY id",
    );
    const [variableRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id, description, category, amount, DATE_FORMAT(received_date, '%Y-%m') AS received_month, DATE_FORMAT(expected_date, '%Y-%m') AS expected_month, status, notes FROM variable_income WHERE status = 'received' ORDER BY id",
    );

    const importedVariableIds = new Set<number>();
    const aggregateVariableMonths = new Set<string>();
    const insertEntry = async (month: string, kind: "fixed" | "extra" | "other", description: unknown, amountValue: unknown, notes: unknown = null) => {
      const amount = Number(amountValue);
      if (!validMonth(month) || !Number.isFinite(amount) || amount <= 0) return;
      await connection.execute(
        "INSERT INTO salary_history_entries (competence_month, kind, company, description, amount, notes) VALUES (?, ?, NULL, ?, ?, ?)",
        [month, kind, String(description || (kind === "fixed" ? "Salário mensal" : "Ganho extra")).trim(), amount, notes ? String(notes) : null],
      );
    };

    for (const closing of closings) {
      const month = String(closing.month || "").slice(0, 7);
      if (!validMonth(month)) continue;
      let details: Record<string, unknown> = {};
      try {
        details = typeof closing.details === "string" ? JSON.parse(closing.details) : (closing.details || {});
      } catch {
        details = {};
      }
      const fixedEntries = Array.isArray(details.fixed) ? details.fixed as Record<string, unknown>[] : [];
      const variableEntries = Array.isArray(details.variable) ? details.variable as Record<string, unknown>[] : [];

      if (fixedEntries.length) {
        for (const entry of fixedEntries) {
          await insertEntry(month, "fixed", entry.description || "Salário mensal", entry.amount, entry.category ? "Categoria: " + entry.category : null);
        }
      } else {
        await insertEntry(month, "fixed", "Renda fixa do mês", closing.fixed_total);
      }

      if (variableEntries.length) {
        for (const entry of variableEntries) {
          const id = Number(entry.id);
          if (Number.isInteger(id) && id > 0) importedVariableIds.add(id);
          await insertEntry(month, "extra", entry.description || "Ganho extra", entry.amount, entry.category ? "Categoria: " + entry.category : null);
        }
      } else {
        if (Number(closing.variable_total) > 0) aggregateVariableMonths.add(month);
        await insertEntry(month, "extra", "Extras recebidos no mês", closing.variable_total);
      }
    }

    const currentMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()).slice(0, 7);
    const hasCurrentClosing = closings.some(row => String(row.month || "").slice(0, 7) === currentMonth);
    if (!hasCurrentClosing) {
      for (const entry of fixedRows) {
        if (Number(entry.active) === 1) {
          await insertEntry(currentMonth, "fixed", entry.description || "Salário mensal", entry.amount, entry.category ? "Categoria: " + entry.category : null);
        }
      }
    }

    for (const entry of variableRows) {
      const id = Number(entry.id);
      const month = String(entry.received_month || entry.expected_month || currentMonth).slice(0, 7);
      if ((Number.isInteger(id) && importedVariableIds.has(id)) || aggregateVariableMonths.has(month)) continue;
      await insertEntry(month, "extra", entry.description || "Ganho extra", entry.amount, entry.notes || (entry.category ? "Categoria: " + entry.category : null));
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function validMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function validate(body: Record<string, unknown>) {
  const month = String(body.competence_month || new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).slice(0, 7));
  const kind = String(body.kind ?? "");
  const description = String(body.description ?? "").trim() || (kind === "fixed" ? "Salário mensal" : kind === "extra" ? "Ganho extra" : "Outro ganho");
  const company = String(body.company ?? "").trim();
  const amount = Number(body.amount);
  if (!validMonth(month)) throw new Error("Selecione um mês válido.");
  if (!["fixed", "extra", "other"].includes(kind)) throw new Error("Tipo de ganho inválido.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Informe um valor maior que zero.");
  return { month, kind, description, company: company || null, amount, notes: String(body.notes ?? "").trim() || null };
}

export async function GET(req: NextRequest) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  try {
    await ensureTable();
    await migrateLegacySalaryData();
    const year = req.nextUrl.searchParams.get("year");
    const month = req.nextUrl.searchParams.get("month");
    if (year && !/^\d{4}$/.test(year)) return NextResponse.json({ error: "Ano inválido." }, { status: 400 });
    if (month && !validMonth(month)) return NextResponse.json({ error: "Mês inválido." }, { status: 400 });
    const [rows] = await db().execute<RowDataPacket[]>(
      month
        ? "SELECT id, competence_month, kind, company, description, amount, notes, created_at, updated_at FROM salary_history_entries WHERE competence_month = ? ORDER BY kind, id DESC"
        : year
          ? "SELECT id, competence_month, kind, company, description, amount, notes, created_at, updated_at FROM salary_history_entries WHERE competence_month >= ? AND competence_month < ? ORDER BY competence_month DESC, kind, id DESC"
          : "SELECT id, competence_month, kind, company, description, amount, notes, created_at, updated_at FROM salary_history_entries ORDER BY competence_month DESC, kind, id DESC",
      month ? [month] : year ? [`${year}-01`, `${Number(year) + 1}-01`] : [],
    );
    return NextResponse.json({ rows });
  } catch (error) {
    console.error("Salary history GET failed:", error);
    return NextResponse.json({ error: "Não foi possível carregar a evolução salarial. Verifique a permissão de criação da tabela no banco." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  try {
    await ensureTable();
    const body = validate(await req.json());
    const [result] = await db().execute(
      "INSERT INTO salary_history_entries (competence_month, kind, company, description, amount, notes) VALUES (?, ?, ?, ?, ?, ?)",
      [body.month, body.kind, body.company, body.description, body.amount, body.notes],
    );
    return NextResponse.json({ ok: true, id: (result as { insertId: number }).insertId });
  } catch (error) {
    console.error("Salary history POST failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível salvar o ganho." }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  try {
    await ensureTable();
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Registro inválido." }, { status: 400 });
    const entry = validate(body);
    const [result] = await db().execute(
      "UPDATE salary_history_entries SET competence_month=?, kind=?, company=?, description=?, amount=?, notes=? WHERE id=?",
      [entry.month, entry.kind, entry.company, entry.description, entry.amount, entry.notes, id],
    );
    if ((result as { affectedRows: number }).affectedRows === 0) return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Salary history PUT failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível editar o ganho." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await authorized(req))) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  try {
    await ensureTable();
    const id = Number((await req.json()).id);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Registro inválido." }, { status: 400 });
    const [result] = await db().execute("DELETE FROM salary_history_entries WHERE id=?", [id]);
    if ((result as { affectedRows: number }).affectedRows === 0) return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Salary history DELETE failed:", error);
    return NextResponse.json({ error: "Não foi possível excluir o ganho." }, { status: 400 });
  }
}
