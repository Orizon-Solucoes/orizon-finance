"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";import {useFinanceMonth} from "@/components/app-shell";

type Row = Record<string, unknown>;
type Planning = { fixed: Row[]; variable: Row[]; closings: Row[] };
const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function amount(row: Row) {
  for (const key of ["amount", "value", "total_amount", "total", "price", "net_amount"]) {
    if (row[key] != null) return Number(row[key]) || 0;
  }
  return 0;
}
function date(row: Row) {
  for (const key of ["date", "paid_date", "payment_date", "received_date", "created_at", "competence_date"]) {
    if (row[key]) return String(row[key]).slice(0, 10);
  }
  return "";
}
const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const shiftMonth = (m: string, n: number) => {
  const d = new Date(m + "-02T12:00:00");
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const labelMonth = (m: string) => new Date(m + "-02T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export default function Reports() {
  const [planning, setPlanning] = useState<Planning>({ fixed: [], variable: [], closings: [] });
  const [expenses, setExpenses] = useState<Row[]>([]);
  const {month,setMonth}=useFinanceMonth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pRes, eRes] = await Promise.all([
        fetch("/api/planning?allIncome=1&month=" + month, { cache: "no-store" }),
        fetch("/api/finance/expenses", { cache: "no-store" }),
      ]);
      const [pData, eData] = await Promise.all([pRes.json(), eRes.json()]);
      if (!pRes.ok) throw new Error(pData.error || "Falha ao carregar rendas.");
      if (!eRes.ok) throw new Error(eData.error || "Falha ao carregar gastos.");
      setPlanning({ fixed: pData.fixed || [], variable: pData.variable || [], closings: pData.closings || [] });
      setExpenses(eData.rows || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar relatórios.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { void load(); }, [load]);

  const report = useMemo(() => {
    const fixed = planning.fixed.filter((r) => Number(r.active) === 1).reduce((s, r) => s + amount(r), 0);
    const variable = planning.variable.filter((r) => r.status === "received" && date(r).startsWith(month))
      .reduce((s, r) => s + amount(r), 0);
    const out = expenses.filter((r) => date(r).startsWith(month)).reduce((s, r) => s + amount(r), 0);
    const closing = planning.closings.find((r) => String(r.month).slice(0, 7) === month);
    const income = closing ? Number(closing.total) || 0 : fixed + variable;
    return { fixed, variable, out, income, balance: income - out, closed: Boolean(closing) };
  }, [planning, expenses, month]);

  function exportCsv() {
    const csv = ["Mês;Renda fixa prevista;Entradas variáveis recebidas;Total de entradas;Gastos;Saldo",
      [month, report.fixed, report.variable, report.income, report.out, report.balance]
        .map((v) => typeof v === "number" ? v.toFixed(2) : v).join(";")].join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "orizon-finance-relatorio-" + month + ".csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return <div>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-semibold">Relatórios</h1><p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Resumo mensal das rendas cadastradas e dos gastos lançados.</p></div>
      <div className="flex gap-2"><button onClick={() => void load()} className="finance-secondary"><RefreshCw size={15}/> Atualizar</button><button onClick={exportCsv} className="finance-primary"><Download size={15}/> Exportar CSV</button></div>
    </header>
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <button onClick={() => setMonth((m) => shiftMonth(m, -1))} className="finance-secondary"><ChevronLeft size={16}/> Anterior</button>
      <button onClick={() => setMonth(currentMonth())} className="finance-secondary">Este mês</button>
      <button onClick={() => setMonth((m) => shiftMonth(m, 1))} className="finance-secondary">Próximo <ChevronRight size={16}/></button>
      <span className="ml-2 text-sm capitalize" style={{ color: "var(--muted)" }}>{labelMonth(month)}</span>
    </div>
    {error && <p className="mb-4 text-sm" style={{ color: "var(--red)" }}>{error}</p>}
    <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[{label:"Renda fixa prevista",value:report.fixed,color:"var(--green)"},{label:"Entradas variáveis recebidas",value:report.variable,color:"var(--green)"},{label:"Total de entradas",value:report.income,color:"var(--text)"},{label:"Gastos",value:report.out,color:"var(--red)"}].map((item) =>
        <div key={item.label} className="rounded-xl border p-5" style={{ background:"var(--card)",borderColor:"var(--border)" }}><div className="text-sm" style={{color:"var(--muted)"}}>{item.label}</div><div className="mt-3 text-xl font-semibold" style={{color:item.color}}>{loading?"—":money(item.value)}</div></div>)}
    </div>
    <section className="rounded-xl border p-5" style={{background:"var(--card)",borderColor:"var(--border)"}}>
      <h2 className="font-semibold">Resultado de {labelMonth(month)}</h2>
      <div className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between"><span>Total de entradas</span><b style={{color:"var(--green)"}}>{loading?"—":money(report.income)}</b></div>
        <div className="flex justify-between"><span>Gastos registrados</span><b style={{color:"var(--red)"}}>{loading?"—":money(report.out)}</b></div>
        <div className="flex justify-between border-t pt-4 text-base" style={{borderColor:"var(--border)"}}><span>Saldo do mês</span><b style={{color:report.balance>=0?"var(--green)":"var(--red)"}}>{loading?"—":money(report.balance)}</b></div>
      </div>
      <p className="mt-4 text-xs" style={{color:"var(--muted)"}}>A renda fixa ativa é considerada prevista. Entradas variáveis só contam quando marcadas como recebidas.{report.closed?" O total de entradas usa o fechamento mensal registrado.":""}</p>
    </section>
  </div>;
}
