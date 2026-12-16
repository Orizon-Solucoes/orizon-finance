import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/session";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  if (!await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  try {
    const pool = db();
    await pool.execute("SELECT 1");
    const samples: number[] = [];

    for (let i = 0; i < 5; i++) {
      const started = performance.now();
      await pool.execute("SELECT 1");
      samples.push(Number((performance.now() - started).toFixed(2)));
    }

    const sorted = [...samples].sort((a, b) => a - b);
    const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;

    return NextResponse.json({
      ok: true,
      database: "orizon_finance",
      samplesMs: samples,
      minMs: sorted[0],
      maxMs: sorted[sorted.length - 1],
      averageMs: Number(average.toFixed(2)),
      note: "Medição de ida e volta entre a aplicação e o TiDB usando a conexão aquecida.",
    });
  } catch (error) {
    console.error("Database diagnostic failed:", error);
    return NextResponse.json(
      { error: "Não foi possível testar a conexão com o banco." },
      { status: 503 },
    );
  }
}
