"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {useFinanceMonth} from "@/components/app-shell";
import {planningBalance} from "@/lib/planning-balance";

type Row = Record<string, unknown>;
type SalaryEntry = Row & { kind: "fixed" | "extra" | "other"; amount: number | string };
type InvoiceEntry = Row & { id: number; amount: number | string; due_date: string; status: string };
type ReceivableEntry = Row & { invoice_id: number; amount: number | string; status: string; received_date: string | null };
const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function amount(row: Row) {
  for (const key of ["amount", "value", "total_amount", "total", "price", "net_amount"]) {
    if (row[key] != null) return Number(row[key]) || 0;
  }
  return 0;
}
function date(row: Row) {
  for (const key of ["date", "paid_date", "payment_date", "received_date", "expected_date", "created_at", "competence_date"]) {
    if (row[key]) return String(row[key]).slice(0, 10);
  }
  return "";
}
const labelMonth = (m: string) => new Date(m + "-02T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export default function Reports() {
  const [salaries, setSalaries] = useState<SalaryEntry[]>([]);
  const [expenses, setExpenses] = useState<Row[]>([]);
  const [invoices, setInvoices] = useState<InvoiceEntry[]>([]);
  const [receivables, setReceivables] = useState<ReceivableEntry[]>([]);
  const {month}=useFinanceMonth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sRes, eRes, pRes] = await Promise.all([
        fetch("/api/salary-history?month=" + month, { cache: "no-store" }),
        fetch("/api/finance/expenses?rowsOnly=1", { cache: "no-store" }),
        fetch("/api/planning?invoices=1&month=" + month, { cache: "no-store" }),
      ]);
      const [sData, eData, pData] = await Promise.all([sRes.json(), eRes.json(), pRes.json()]);
      if (!sRes.ok) throw new Error(sData.error || "Falha ao carregar salários.");
      if (!eRes.ok) throw new Error(eData.error || "Falha ao carregar gastos.");
      if (!pRes.ok) throw new Error(pData.error || "Falha ao carregar faturas e recebíveis.");
      setSalaries(sData.rows || []);
      setExpenses(eData.rows || []);
      setInvoices(pData.invoices || []);
      setReceivables(pData.receivables || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar relatórios.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { void load(); }, [load]);

  const report = useMemo(() => {
    const fixed = salaries.filter((r) => r.kind === "fixed").reduce((s, r) => s + amount(r), 0);
    const variable = salaries.filter((r) => r.kind === "extra" || r.kind === "other").reduce((s, r) => s + amount(r), 0);
    const out = expenses.filter((r) => {
      const expenseDate = String(r.expense_date ?? r.date ?? r.occurred_at ?? r.created_at ?? r.due_date ?? date(r));
      return expenseDate.slice(0, 7) === month;
    }).reduce((s, r) => s + amount(r), 0);
    const monthInvoices = invoices.filter((r) => String(r.due_date ?? "").slice(0, 7) === month);
    const invoiceIds = new Set(monthInvoices.map((r) => Number(r.id)));
    const monthReceivables = receivables.filter((r) => invoiceIds.has(Number(r.invoice_id)));
    const invoiceTotal = monthInvoices.reduce((s, r) => s + amount(r), 0);
    const receivablesTotal = monthReceivables.reduce((s, r) => s + amount(r), 0);
    const income = fixed + variable;
    const balances = planningBalance(salaries, monthInvoices, monthReceivables, month);
    const balance = balances.balance - out;
    const projected = balances.projected - out;
    return { fixed, variable, out, income, invoiceTotal, receivablesTotal, pending: balances.pending, received: balances.received, balance, projected };
  }, [salaries, expenses, invoices, receivables, month]);

  function exportCsv() {
    const csv = ["Mês;Salários fixos;Extras e outros ganhos;Valores a receber;Total das faturas;Despesas fora das faturas;Saldo realizado;Saldo projetado",
      [month, report.fixed, report.variable, report.receivablesTotal, report.invoiceTotal, report.out, report.balance, report.projected]
        .map((v) => typeof v === "number" ? v.toFixed(2) : v).join(";")].join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "orizon-finance-relatorio-" + month + ".csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return <div>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-semibold">Relatórios</h1><p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Resumo mensal de rendas, valores a receber, faturas e despesas.</p></div>
      <div className="flex gap-2"><button onClick={() => void load()} className="finance-secondary"><RefreshCw size={15}/> Atualizar</button><button onClick={exportCsv} className="finance-primary"><Download size={15}/> Exportar CSV</button></div>
    </header>
    {error && <p className="mb-4 text-sm" style={{ color: "var(--red)" }}>{error}</p>}
    <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[{label:"Salários fixos cadastrados",value:report.fixed,color:"var(--green)"},{label:"Extras e outros ganhos",value:report.variable,color:"var(--green)"},{label:"Valores a receber",value:report.receivablesTotal,color:"var(--green)"},{label:"Total das faturas",value:report.invoiceTotal,color:"var(--red)"},{label:"Despesas fora das faturas",value:report.out,color:"var(--red)"},{label:"Total de entradas cadastradas",value:report.income + report.receivablesTotal,color:"var(--text)"}].map((item) =>
        <div key={item.label} className="rounded-xl border p-5" style={{ background:"var(--card)",borderColor:"var(--border)" }}><div className="text-sm" style={{color:"var(--muted)"}}>{item.label}</div><div className="mt-3 text-xl font-semibold" style={{color:item.color}}>{loading?"—":money(item.value)}</div></div>)}
    </div>
    <section className="rounded-xl border p-5" style={{background:"var(--card)",borderColor:"var(--border)"}}>
      <h2 className="font-semibold">Resultado de {labelMonth(month)}</h2>
      <div className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between"><span>Salários e ganhos</span><b style={{color:"var(--green)"}}>{loading?"—":money(report.income)}</b></div>
        <div className="flex justify-between"><span>Recebido de terceiros no mês</span><b style={{color:"var(--green)"}}>{loading?"—":money(report.received)}</b></div>
        <div className="flex justify-between"><span>Ainda pendente de recebimento</span><b style={{color:"var(--amber)"}}>{loading?"—":money(report.pending)}</b></div>
        <div className="flex justify-between"><span>Total das faturas (pagas e pendentes)</span><b style={{color:"var(--red)"}}>{loading?"—":money(report.invoiceTotal)}</b></div>
        <div className="flex justify-between"><span>Despesas fora das faturas</span><b style={{color:"var(--red)"}}>{loading?"—":money(report.out)}</b></div>
        <div className="flex justify-between border-t pt-4 text-base" style={{borderColor:"var(--border)"}}><span>Saldo realizado</span><b style={{color:report.balance>=0?"var(--green)":"var(--red)"}}>{loading?"—":money(report.balance)}</b></div>
        <div className="flex justify-between"><span>Saldo projetado</span><b style={{color:report.projected>=0?"var(--green)":"var(--red)"}}>{loading?"—":money(report.projected)}</b></div>
      </div>
      <p className="mt-4 text-xs" style={{color:"var(--muted)"}}>Saldo realizado = salários e ganhos + recebimentos confirmados no mês − todas as faturas − despesas fora das faturas. Saldo projetado acrescenta os recebíveis ainda pendentes.</p>
    </section>
  </div>;
}
