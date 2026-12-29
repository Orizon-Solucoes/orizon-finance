"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useFinanceMonth } from "@/components/app-shell";
import { formatBRLInput, formatBRLValue, parseBRLInput } from "@/lib/currency";
import { formatDateBR, dateInputValue } from "@/lib/date";
import { planningBalance } from "@/lib/planning-balance";
import { CalendarDays, CheckCircle2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

type Invoice = { id: number; bank_name: string; amount: number | string; due_date: string; status: string; paid_date: string | null };
type Salary = { id: number; kind: "fixed" | "extra" | "other"; amount: number | string; description: string };
type Receivable = { id: number; person_name: string; description: string; amount: number | string; status: string; received_date: string | null };
type Expense = Record<string, unknown>;
const expenseAmount = (item: Expense) => Number(item.amount ?? item.value ?? item.total_amount ?? item.total ?? item.net_amount ?? 0) || 0;
const money = (value: number) => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = (value?: string | null) => dateInputValue(value);
const monthLabel = (month: string) => new Date(month + "-02T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export default function Planejamento() {
  const { month } = useFinanceMonth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [receivables, setReceivables] = useState<Receivable[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Invoice | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [invoiceResponse, salaryResponse, receivableResponse, expenseResponse] = await Promise.all([
        fetch("/api/planning?invoices=1&month=" + month, { cache: "no-store" }),
        fetch("/api/salary-history?month=" + month, { cache: "no-store" }),
        fetch("/api/planning-receivables?month=" + month, { cache: "no-store" }),
        fetch("/api/finance/expenses?rowsOnly=1", { cache: "no-store" }),
      ]);
      const [invoiceData, salaryData, receivableData, expenseData] = await Promise.all([invoiceResponse.json(), salaryResponse.json(), receivableResponse.json(), expenseResponse.json()]);
      if (!invoiceResponse.ok) throw new Error(invoiceData.error || "Não foi possível carregar as faturas.");
      if (!salaryResponse.ok) throw new Error(salaryData.error || "Não foi possível carregar os salários.");
      if (!receivableResponse.ok) throw new Error(receivableData.error || "Não foi possível carregar os valores a receber.");
      if (!expenseResponse.ok) throw new Error(expenseData.error || "Não foi possível carregar as despesas.");
      setInvoices(invoiceData.invoices || []);
      setSalaries(salaryData.rows || []);
      setReceivables(receivableData.rows || []);
      setExpenses(expenseData.rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar o planejamento.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { void load(); }, [load]);

  const totals = useMemo(() => {
    const fixed = salaries.filter(item => item.kind === "fixed").reduce((sum, item) => sum + Number(item.amount), 0);
    const extras = salaries.filter(item => item.kind !== "fixed").reduce((sum, item) => sum + Number(item.amount), 0);
    const outsideExpenses = expenses.filter(item => {
      const expenseDate = String(item.expense_date ?? item.date ?? item.occurred_at ?? item.created_at ?? item.due_date ?? "");
      return expenseDate.slice(0, 7) === month;
    }).reduce((sum, item) => sum + expenseAmount(item), 0);
    const balance = planningBalance(salaries, invoices, receivables, month);
    return { fixed, extras, outsideExpenses, ...balance, balance: balance.balance - outsideExpenses, projected: balance.projected - outsideExpenses };
  }, [invoices, salaries, receivables, expenses, month]);

  function startNew() {
    setEditing({ id: 0, bank_name: "", amount: 0, due_date: month + "-10", status: "pending", paid_date: null });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      type: "invoice",
      id: editing.id || undefined,
      bank_name: form.get("bank_name"),
      amount: parseBRLInput(String(form.get("amount") || "")),
      due_date: form.get("due_date"),
      status: form.get("status"),
      paid_date: form.get("paid_date") || null,
    };
    try {
      const response = await fetch("/api/planning", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível salvar a fatura.");
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar a fatura.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePaid(invoice: Invoice) {
    try {
      const response = await fetch("/api/planning", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "invoice", id: invoice.id, paid: invoice.status !== "paid" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível atualizar a fatura.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao atualizar a fatura.");
    }
  }

  async function remove(invoice: Invoice) {
    if (!window.confirm("Excluir esta fatura definitivamente?")) return;
    try {
      const response = await fetch("/api/planning", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "invoice", id: invoice.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível excluir a fatura.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao excluir a fatura.");
    }
  }

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">Planejamento financeiro</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>Acompanhe os ganhos cadastrados em Salários e organize as faturas do período.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => void load()} className="finance-secondary"><RefreshCw size={15}/> Atualizar</button>
        <button onClick={startNew} className="finance-primary"><Plus size={15}/> Nova fatura</button>
      </div>
    </header>

    {error && <p className="rounded-xl border p-3 text-sm" style={{ borderColor: "var(--border)", color: "var(--red)" }}>{error}</p>}

    <section className="finance-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="flex items-center gap-2 text-sm font-semibold capitalize"><CalendarDays size={16} style={{ color: "var(--accent)" }}/>{monthLabel(month)}</div><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Resumo de ganhos, recebimentos, faturas e despesas do mês.</p></div>
        <Link href="/salarios" className="finance-secondary">Gerenciar salários</Link>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: "Salários fixos", value: totals.fixed, color: "var(--green)" }, { label: "Extras e outros ganhos", value: totals.extras, color: "var(--green)" }, { label: "Total de ganhos", value: totals.income, color: "var(--text)" }, { label: "Total das faturas", value: totals.invoiceTotal, color: "var(--red)" }, { label: "Despesas fora das faturas", value: totals.outsideExpenses, color: "var(--red)" }, { label: "Terceiros a receber", value: totals.pending, color: "var(--amber)" }, { label: "Recebido de terceiros no mês", value: totals.received, color: "var(--green)" }].map(item => <div key={item.label} className="rounded-xl border p-4" style={{ background: "var(--card2)", borderColor: "var(--border)" }}><p className="text-xs" style={{ color: "var(--muted)" }}>{item.label}</p><b className="mt-2 block text-xl tabular-nums" style={{ color: item.color }}>{loading ? "—" : money(item.value)}</b></div>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm" style={{ borderColor: "var(--border)" }}><span style={{ color: "var(--muted)" }}>Saldo realizado, sem recebimentos pendentes</span><b className="text-lg tabular-nums" style={{ color: totals.balance >= 0 ? "var(--green)" : "var(--red)" }}>{loading ? "—" : money(totals.balance)}</b></div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span style={{ color: "var(--muted)" }}>Saldo projetado se todos os terceiros pagarem</span><b className="tabular-nums">{loading ? "—" : money(totals.projected)}</b></div>
      <Link href="/faturas" className="finance-secondary mt-3">Gerenciar valores a receber nas faturas</Link>
    </section>

    <section className="finance-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:p-5" style={{ borderColor: "var(--border)" }}>
        <div><h2 className="font-semibold">Faturas do mês</h2><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>{invoices.length} fatura(s) · {money(totals.invoiceTotal)}</p></div>
        <button onClick={startNew} className="finance-primary"><Plus size={15}/> Nova fatura</button>
      </div>
      {loading ? <p className="p-8 text-sm" style={{ color: "var(--muted)" }}>Carregando planejamento...</p> : invoices.length ? <div className="overflow-x-auto"><table className="finance-table text-left text-sm"><thead><tr><th>Fatura</th><th>Valor</th><th>Vencimento</th><th>Situação</th><th className="text-right">Ações</th></tr></thead><tbody>{invoices.map(invoice => <tr key={invoice.id}><td className="font-medium">{invoice.bank_name}</td><td className="tabular-nums">{money(Number(invoice.amount))}</td><td>{formatDateBR(invoice.due_date)}</td><td><span style={{ color: invoice.status === "paid" ? "var(--green)" : "var(--amber)" }}>{invoice.status === "paid" ? "Paga" : "Pendente"}</span></td><td><div className="flex justify-end gap-1"><button title={invoice.status === "paid" ? "Marcar pendente" : "Marcar paga"} onClick={() => void togglePaid(invoice)} className="finance-action"><CheckCircle2 size={16}/></button><button title="Editar fatura" onClick={() => setEditing(invoice)} className="finance-action"><Pencil size={16}/></button><button title="Excluir fatura" onClick={() => void remove(invoice)} className="finance-action finance-action-danger"><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div> : <div className="finance-empty"><strong>Nenhuma fatura neste mês</strong><p className="text-xs">Cadastre uma fatura para acompanhar vencimentos e pagamentos.</p><button onClick={startNew} className="finance-primary mt-4"><Plus size={15}/> Nova fatura</button></div>}
    </section>

    {editing && <div className="finance-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4">
      <form onSubmit={save} className="finance-modal my-auto w-full max-w-lg space-y-4 rounded-2xl border p-5 sm:p-6" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{editing.id ? "Editar fatura" : "Nova fatura"}</h2><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Informe o valor e os dados que tiver disponíveis.</p></div><button type="button" onClick={() => setEditing(null)} className="finance-action" aria-label="Fechar formulário">×</button></div>
        <label className="finance-field">Banco ou nome da fatura<input name="bank_name" defaultValue={editing.bank_name} className="finance-input" placeholder="Ex.: Nubank"/></label>
        <label className="finance-field">Valor (R$)<input name="amount" type="text" inputMode="decimal" defaultValue={formatBRLValue(editing.amount)} onChange={event => { event.currentTarget.value = formatBRLInput(event.currentTarget.value); }} className="finance-input" placeholder="0,00"/></label>
        <label className="finance-field">Vencimento<input name="due_date" type="date" lang="pt-BR" defaultValue={date(editing.due_date)} className="finance-input"/></label>
        <label className="finance-field">Situação<select name="status" defaultValue={editing.status} className="finance-input"><option value="pending">Pendente</option><option value="paid">Paga</option></select></label>
        <label className="finance-field">Data de pagamento<input name="paid_date" type="date" lang="pt-BR" defaultValue={date(editing.paid_date)} className="finance-input"/></label>
        <div className="flex justify-end gap-2 border-t pt-4" style={{ borderColor: "var(--border)" }}><button type="button" onClick={() => setEditing(null)} className="finance-secondary">Cancelar</button><button disabled={saving} className="finance-primary">{saving ? "Salvando..." : "Salvar fatura"}</button></div>
      </form>
    </div>}
  </div>;
}
