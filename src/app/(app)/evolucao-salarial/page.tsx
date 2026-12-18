"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatBRLInput, formatBRLValue, parseBRLInput } from "@/lib/currency";
import { Banknote, Building2, CalendarDays, ChevronLeft, ChevronRight, CirclePlus, Pencil, Plus, RefreshCw, Sparkles, Trash2, TrendingUp, Wallet, X } from "lucide-react";

type Entry = {
  id: number;
  competence_month: string;
  kind: "fixed" | "extra" | "other";
  company: string | null;
  description: string;
  amount: number | string;
  notes: string | null;
};
type Draft = { id?: number; competence_month: string; kind: "fixed" | "extra" | "other"; company: string; description: string; amount: string; notes: string };
const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = `${currentYear}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const monthName = (month: string, short = false) => new Date(month + "-02T12:00:00").toLocaleDateString("pt-BR", { month: short ? "short" : "long" }).replace(".", "");
const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;
const emptyDraft = (month: string): Draft => ({ competence_month: month, kind: "fixed", company: "", description: "", amount: "", notes: "" });
const kindLabel = (kind: Entry["kind"]) => kind === "fixed" ? "Fixo / empresa" : kind === "extra" ? "Extra" : "Outro ganho";

export default function EvolucaoSalarial() {
  const [year, setYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [rows, setRows] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/salary-history?year=" + year, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível carregar o histórico.");
      setRows(data.rows || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar evolução salarial.");
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!selectedMonth.startsWith(String(year))) setSelectedMonth(`${year}-01`);
  }, [year, selectedMonth]);

  const monthStats = useMemo(() => Array.from({ length: 12 }, (_, index) => {
    const month = monthKey(year, index + 1);
    const items = rows.filter(row => row.competence_month === month);
    const fixed = items.filter(row => row.kind === "fixed").reduce((sum, row) => sum + Number(row.amount), 0);
    const extras = items.filter(row => row.kind === "extra").reduce((sum, row) => sum + Number(row.amount), 0);
    const other = items.filter(row => row.kind === "other").reduce((sum, row) => sum + Number(row.amount), 0);
    return { month, items, fixed, extras, other, total: fixed + extras + other };
  }), [rows, year]);

  const stats = useMemo(() => {
    const total = monthStats.reduce((sum, month) => sum + month.total, 0);
    const fixed = monthStats.reduce((sum, month) => sum + month.fixed, 0);
    const extras = monthStats.reduce((sum, month) => sum + month.extras + month.other, 0);
    const activeMonths = monthStats.filter(month => month.items.length > 0).length;
    const average = activeMonths ? total / activeMonths : 0;
    const best = monthStats.reduce((max, month) => month.total > max.total ? month : max, monthStats[0]);
    return { total, fixed, extras, average, activeMonths, best };
  }, [monthStats]);

  const selected = monthStats.find(month => month.month === selectedMonth) || monthStats[0];
  const maxMonth = Math.max(1, ...monthStats.map(month => month.total));
  const chartPoints = monthStats.map((month, index) => {
    const x = 28 + index * 54;
    const y = 154 - (month.total / maxMonth) * 118;
    return { x, y, month };
  });
  const linePath = chartPoints.map(point => `${point.x},${point.y}`).join(" ");

  function startNew(kind: Draft["kind"] = "fixed") {
    setDraft({ ...emptyDraft(selectedMonth), kind });
  }
  function startEdit(row: Entry) {
    setDraft({ id: row.id, competence_month: row.competence_month, kind: row.kind, company: row.company || "", description: row.description, amount: formatBRLValue(row.amount), notes: row.notes || "" });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/salary-history", {
        method: draft.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, amount: parseBRLInput(draft.amount) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível salvar.");
      setSelectedMonth(draft.competence_month);
      if (Number(draft.competence_month.slice(0, 4)) !== year) setYear(Number(draft.competence_month.slice(0, 4)));
      setDraft(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar registro.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Entry) {
    if (!window.confirm("Excluir este ganho do histórico?")) return;
    try {
      const response = await fetch("/api/salary-history", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível excluir.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir registro.");
    }
  }

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em]" style={{ color: "var(--accent)" }}><TrendingUp size={14}/> Análise de rendimentos</div>
        <h1 className="text-2xl font-semibold tracking-tight">Evolução salarial</h1>
        <p className="mt-1 max-w-2xl text-sm" style={{ color: "var(--muted)" }}>Registre quanto entrou em cada mês, organize salário fixo e extras e acompanhe a evolução dos seus ganhos.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => void load()} className="finance-secondary"><RefreshCw size={15}/> Atualizar</button>
        <button onClick={() => startNew("fixed")} className="finance-primary"><Plus size={16}/> Registrar ganho</button>
      </div>
    </header>

    {error && <div className="rounded-xl border p-3 text-sm" style={{ borderColor: "color-mix(in srgb, var(--red) 40%, transparent)", color: "var(--red)", background: "color-mix(in srgb, var(--red) 7%, transparent)" }}>{error}</div>}

    <section className="rounded-2xl border p-4 sm:p-5" style={{ background: "linear-gradient(135deg, var(--card), var(--card2))", borderColor: "var(--border)" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--muted)" }}>Período de análise</p><div className="mt-1 text-xl font-semibold">{year}</div></div>
        <div className="flex items-center gap-2">
          <button aria-label="Ano anterior" onClick={() => setYear(value => value - 1)} className="finance-secondary !px-3"><ChevronLeft size={17}/></button>
          <button onClick={() => { setYear(currentYear); setSelectedMonth(currentMonth); }} className="finance-secondary">Ano atual</button>
          <button aria-label="Próximo ano" onClick={() => setYear(value => value + 1)} disabled={year >= currentYear + 5} className="finance-secondary !px-3"><ChevronRight size={17}/></button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
        {monthStats.map(month => {
          const active = selectedMonth === month.month;
          return <button key={month.month} onClick={() => setSelectedMonth(month.month)} className="rounded-xl border p-3 text-left transition hover:-translate-y-0.5" style={{ background: active ? "var(--accent-soft)" : "var(--card)", borderColor: active ? "var(--accent)" : "var(--border)", color: active ? "var(--text)" : "var(--muted)" }}>
            <span className="block text-xs font-semibold capitalize">{monthName(month.month, true)}</span>
            <span className="mt-1 block text-sm font-semibold tabular-nums" style={{ color: month.total ? "var(--text)" : "var(--muted)" }}>{month.total ? money(month.total) : "—"}</span>
            <span className="mt-1 block text-[10px]">{month.items.length ? `${month.items.length} lançamento(s)` : "Sem registro"}</span>
          </button>;
        })}
      </div>
    </section>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Total recebido no ano", value: stats.total, hint: "Soma de todos os ganhos registrados", icon: Wallet, color: "var(--green)" },
        { label: "Média por mês registrado", value: stats.average, hint: `Considerando ${stats.activeMonths} mês(es) com lançamentos`, icon: TrendingUp, color: "var(--accent)" },
        { label: "Total de valores fixos", value: stats.fixed, hint: "Salários e pagamentos de empresas", icon: Building2, color: "var(--green)" },
        { label: "Extras e outros ganhos", value: stats.extras, hint: "Serviços, bônus, vendas e adicionais", icon: Sparkles, color: "var(--accent)" },
      ].map(item => { const Icon = item.icon; return <div key={item.label} className="rounded-xl border p-4 sm:p-5" style={{ background: "var(--card)", borderColor: "var(--border)", boxShadow: `inset 0 2px 0 color-mix(in srgb, ${item.color} 55%, transparent)` }}>
        <div className="flex items-center justify-between gap-2 text-xs font-medium" style={{ color: "var(--muted)" }}><span>{item.label}</span><span className="flex size-8 items-center justify-center rounded-lg" style={{ background: `color-mix(in srgb, ${item.color} 12%, transparent)`, color: item.color }}><Icon size={17}/></span></div>
        <div className="mt-3 text-xl font-semibold tabular-nums">{loading ? "—" : money(item.value)}</div>
        <p className="mt-1 text-[11px]" style={{ color: "var(--muted)" }}>{item.hint}</p>
      </div>; })}
    </section>

    <section className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
      <div className="rounded-xl border p-4 sm:p-5" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h2 className="font-semibold">Curva de rendimentos</h2><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Total recebido em cada mês de {year}.</p></div>
          <span className="rounded-lg px-2.5 py-1 text-xs" style={{ background: "var(--surface-hover)", color: "var(--muted)" }}>Visão anual</span>
        </div>
        <div className="mt-4 overflow-hidden">
          <svg viewBox="0 0 680 190" role="img" aria-label={`Gráfico de rendimentos mensais de ${year}`} className="h-auto w-full">
            {[36, 95, 154].map(y => <line key={y} x1="20" x2="660" y1={y} y2={y} stroke="var(--border)" strokeDasharray="4 5"/> )}
            <polyline points={linePath} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            {chartPoints.map(point => <g key={point.month.month}>
              <circle cx={point.x} cy={point.y} r={selectedMonth === point.month.month ? 5 : 3.5} fill="var(--accent)" stroke="var(--card)" strokeWidth="2"/>
              <text x={point.x} y="178" textAnchor="middle" fill="var(--muted)" fontSize="10">{monthName(point.month.month, true)}</text>
            </g>)}
          </svg>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs" style={{ color: "var(--muted)" }}><span>Maior mês: {stats.best.total ? money(stats.best.total) + " · " + monthName(stats.best.month, true) : "—"}</span><span>{stats.activeMonths}/12 meses registrados</span></div>
      </div>
      <div className="rounded-xl border p-4 sm:p-5" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <h2 className="font-semibold">Composição anual</h2><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Participação de cada tipo de ganho.</p>
        <div className="mt-6 space-y-5">
          {[{ label: "Fixo / empresa", value: stats.fixed, color: "var(--green)" }, { label: "Extras e outros", value: stats.extras, color: "var(--accent)" }].map(item => {
            const pct = stats.total ? item.value / stats.total * 100 : 0;
            return <div key={item.label}><div className="mb-2 flex justify-between gap-2 text-sm"><span style={{ color: "var(--muted)" }}>{item.label}</span><b>{money(item.value)}</b></div><div className="h-2 overflow-hidden rounded-full" style={{ background: "var(--surface-hover)" }}><div className="h-full rounded-full" style={{ width: pct + "%", background: item.color }}/></div><p className="mt-1 text-right text-[11px]" style={{ color: "var(--muted)" }}>{pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% do total</p></div>;
          })}
          <div className="rounded-xl p-3" style={{ background: "var(--surface-hover)" }}><div className="text-xs" style={{ color: "var(--muted)" }}>Média mensal registrada</div><div className="mt-1 text-lg font-semibold">{money(stats.average)}</div></div>
        </div>
      </div>
    </section>

    <section className="rounded-xl border p-4 sm:p-5" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="flex items-center gap-2"><CalendarDays size={17} style={{ color: "var(--accent)" }}/><h2 className="font-semibold capitalize">{monthName(selectedMonth)} de {year}</h2></div><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Detalhamento dos valores que você recebeu neste mês.</p></div>
        <div className="flex flex-wrap gap-2"><button onClick={() => startNew("extra")} className="finance-secondary"><CirclePlus size={15}/> Adicionar extra</button><button onClick={() => startNew("fixed")} className="finance-primary"><Plus size={15}/> Adicionar ganho</button></div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[{ label: "Fixo / empresa", value: selected.fixed }, { label: "Extras", value: selected.extras }, { label: "Total do mês", value: selected.total }].map(item => <div key={item.label} className="rounded-xl p-3" style={{ background: "var(--surface-hover)" }}><p className="text-xs" style={{ color: "var(--muted)" }}>{item.label}</p><p className="mt-1 text-lg font-semibold tabular-nums">{money(item.value)}</p></div>)}
      </div>
      <div className="mt-4 divide-y" style={{ borderColor: "var(--border)" }}>
        {selected.items.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex min-w-0 items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg" style={{ background: "var(--surface-hover)", color: row.kind === "fixed" ? "var(--green)" : "var(--accent)" }}>{row.kind === "fixed" ? <Building2 size={17}/> : <Banknote size={17}/>}</span><div className="min-w-0"><p className="truncate text-sm font-semibold">{row.description}</p><p className="mt-0.5 truncate text-xs" style={{ color: "var(--muted)" }}>{kindLabel(row.kind)}{row.company ? " · " + row.company : ""}{row.notes ? " · " + row.notes : ""}</p></div></div>
          <div className="flex items-center gap-3"><b className="text-sm tabular-nums">{money(Number(row.amount))}</b><button aria-label="Editar ganho" onClick={() => startEdit(row)} className="rounded-lg p-2 hover:bg-white/5"><Pencil size={15}/></button><button aria-label="Excluir ganho" onClick={() => void remove(row)} className="rounded-lg p-2 hover:bg-white/5" style={{ color: "var(--red)" }}><Trash2 size={15}/></button></div>
        </div>)}
        {!selected.items.length && <div className="py-10 text-center"><div className="mx-auto flex size-11 items-center justify-center rounded-xl" style={{ background: "var(--surface-hover)", color: "var(--muted)" }}><Banknote size={20}/></div><p className="mt-3 text-sm font-medium">Nenhum ganho registrado neste mês</p><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Adicione o salário da empresa e os extras recebidos.</p><button onClick={() => startNew("fixed")} className="finance-primary mt-4"><Plus size={15}/> Registrar primeiro ganho</button></div>}
      </div>
    </section>

    {draft && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <form onSubmit={save} className="my-auto w-full max-w-xl space-y-4 rounded-2xl border p-5 sm:p-6" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{draft.id ? "Editar ganho" : "Registrar ganho"}</h2><p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Informe o que realmente recebeu no mês selecionado.</p></div><button type="button" aria-label="Fechar" onClick={() => setDraft(null)} className="rounded-lg p-2 hover:bg-white/5"><X size={18}/></button></div>
        <label className="finance-field">Mês de referência<input required type="month" className="finance-input" value={draft.competence_month} onChange={event => setDraft({ ...draft, competence_month: event.target.value })}/></label>
        <label className="finance-field">Tipo de ganho<select className="finance-input" value={draft.kind} onChange={event => setDraft({ ...draft, kind: event.target.value as Draft["kind"] })}><option value="fixed">Valor fixo / empresa</option><option value="extra">Extra</option><option value="other">Outro ganho</option></select></label>
        {draft.kind === "fixed" && <label className="finance-field">Empresa / origem<input required className="finance-input" placeholder="Ex.: SEICE" value={draft.company} onChange={event => setDraft({ ...draft, company: event.target.value })}/></label>}
        <label className="finance-field">{draft.kind === "fixed" ? "Descrição do pagamento" : "Descrição do extra"}<input required className="finance-input" placeholder={draft.kind === "fixed" ? "Ex.: Salário mensal" : "Ex.: Manutenção de computador"} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })}/></label>
        <label className="finance-field">Valor recebido (R$)<input required type="text" inputMode="decimal" className="finance-input" placeholder="0,00" value={draft.amount} onChange={event => setDraft({ ...draft, amount: formatBRLInput(event.target.value) })}/></label>
        <label className="finance-field">Observações <span className="font-normal" style={{ color: "var(--muted)" }}>(opcional)</span><textarea rows={2} className="finance-input" placeholder="Detalhes adicionais deste recebimento..." value={draft.notes} onChange={event => setDraft({ ...draft, notes: event.target.value })}/></label>
        <div className="flex justify-end gap-2 border-t pt-4" style={{ borderColor: "var(--border)" }}><button type="button" onClick={() => setDraft(null)} className="finance-secondary">Cancelar</button><button disabled={saving} className="finance-primary">{saving ? "Salvando..." : "Salvar ganho"}</button></div>
      </form>
    </div>}
  </div>;
}
