import {NextRequest,NextResponse} from "next/server";
import {verifySessionToken,SESSION_COOKIE} from "@/lib/session";
import {db} from "@/lib/db";
import type {RowDataPacket} from "mysql2/promise";

export async function GET(req: NextRequest) {
  if (!await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.json({error:"Não autenticado"},{status:401});
  const month = req.nextUrl.searchParams.get("month") || "";
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return NextResponse.json({error:"Mês inválido."},{status:400});
  const [year,m] = month.split("-").map(Number);
  const next = `${m===12?year+1:year}-${String(m===12?1:m+1).padStart(2,"0")}-01`;
  try {
    const [rows] = await db().execute<RowDataPacket[]>(
      `SELECT r.id,r.person_name,r.description,r.amount,r.status,r.received_date
       FROM invoice_receivables r JOIN simple_invoices i ON i.id=r.invoice_id
       WHERE (r.status='pending' AND COALESCE(i.paid_date,i.due_date) < ?)
          OR (r.status='received' AND r.received_date >= ? AND r.received_date < ?)`,[next,month+"-01",next]);
    return NextResponse.json({rows});
  } catch { return NextResponse.json({error:"Falha ao carregar valores a receber."},{status:500}); }
}
