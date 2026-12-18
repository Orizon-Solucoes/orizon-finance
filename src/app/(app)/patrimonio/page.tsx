"use client";

import { useEffect, useState } from "react";
import { formatBRLInput, parseBRLInput } from "@/lib/currency";
import { Wallet, PiggyBank, Save, RefreshCw } from "lucide-react";

const money = (v: number) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatAmount = (value: number | string) => {
  const number = typeof value === "number" ? value : parseAmount(value);
  return number.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const parseAmount = (value: string) => {
  const normalized = value.trim().replace(/\./g, "").replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
};

const cleanAmountInput = (value: string) => {
  const cleaned = value.replace(/[^\d,]/g, "");
  const commaIndex = cleaned.indexOf(",");
  if (commaIndex === -1) return cleaned;
  return cleaned.slice(0, commaIndex + 1) + cleaned.slice(commaIndex + 1).replace(/,/g, "").slice(0, 2);
};

export default function Patrimonio() {
  const [saldo, setSaldo] = useState("0,00");
  const [reserva, setReserva] = useState("0,00");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/patrimonio", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setSaldo(formatAmount(Number(data.saldo_conta || 0)));
      setReserva(formatAmount(Number(data.reserva_financeira || 0)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar patrimônio.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/patrimonio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          saldo_conta: parseAmount(saldo),
          reserva_financeira: parseAmount(reserva),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setSaldo(formatAmount(parseAmount(saldo)));
      setReserva(formatAmount(parseAmount(reserva)));
      setSuccess("Patrimônio atualizado com sucesso.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Patrimônio financeiro</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            Informe os valores atuais que você tem em conta e na reserva. Eles não são calculados pelas movimentações mensais.
          </p>
        </div>
        <button onClick={() => void load()} className="finance-secondary">
          <RefreshCw size={15} />Atualizar
        </button>
      </header>

      {error && (
        <p className="mb-4 rounded-lg border p-3 text-sm" style={{ color: "var(--red)", borderColor: "var(--border)" }}>
          {error}
        </p>
      )}
      {success && (
        <p className="mb-4 rounded-lg border p-3 text-sm" style={{ color: "var(--green)", borderColor: "var(--border)" }}>
          {success}
        </p>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border p-5" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
          <div className="mb-3 flex items-center gap-2 text-sm" style={{ color: "var(--muted)" }}>
            <Wallet size={18} style={{ color: "var(--green)" }} />Saldo total em contas
          </div>
          <b className="text-2xl">{loading ? "—" : money(parseAmount(saldo))}</b>
          <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
            Soma de todas as suas contas bancárias, lançada em um único valor.
          </p>
        </div>
        <div className="rounded-xl border p-5" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
          <div className="mb-3 flex items-center gap-2 text-sm" style={{ color: "var(--muted)" }}>
            <PiggyBank size={18} style={{ color: "var(--accent)" }} />Reserva financeira
          </div>
          <b className="text-2xl">{loading ? "—" : money(parseAmount(reserva))}</b>
          <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
            Dinheiro separado como reserva. Não entra no disponível total do dashboard.
          </p>
        </div>
      </div>

      <form onSubmit={save} className="rounded-xl border p-5 sm:p-6" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <h2 className="mb-1 font-semibold">Atualizar valores</h2>
        <p className="mb-5 text-xs" style={{ color: "var(--muted)" }}>
          Edite manualmente sempre que o saldo mudar. A sobra mensal nunca altera este saldo automaticamente.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="finance-field">
            Saldo atual em contas (R$)
            <input
              className="finance-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              value={saldo}
              onChange={(e) => setSaldo(cleanAmountInput(e.target.value))}
              onBlur={() => setSaldo(formatAmount(parseAmount(saldo)))}
              placeholder="0,00"
            />
          </label>
          <label className="finance-field">
            Reserva financeira (R$)
            <input
              className="finance-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              value={reserva}
              onChange={(e) => setReserva(cleanAmountInput(e.target.value))}
              onBlur={() => setReserva(formatAmount(parseAmount(reserva)))}
              placeholder="0,00"
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end">
          <button disabled={loading || saving} className="finance-primary">
            <Save size={16} />{saving ? "Salvando..." : "Salvar patrimônio"}
          </button>
        </div>
      </form>
      <p className="mt-4 text-xs" style={{ color: "var(--muted)" }}>
        No dashboard, Disponível total = Sobra do mês + Saldo atual em contas. A reserva é exibida separadamente.
      </p>
    </div>
  );
}
