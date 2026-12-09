"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { WalletCards, LayoutDashboard, TrendingUp, TrendingDown, LogOut, Menu, Settings, ChartNoAxesCombined, CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";
import { createContext, useContext, useState } from "react";

const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const FinanceMonthContext = createContext<{ month: string; setMonth: (m: string) => void }>({ month: currentMonth(), setMonth: () => {} });
export function useFinanceMonth() { return useContext(FinanceMonthContext); }
const shiftMonth = (m: string, n: number) => {
  const d = new Date(m + "-02T12:00:00");
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const monthShort = (m: string) => new Date(m + "-02T12:00:00").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
const monthFull = (m: string) => new Date(m + "-02T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
const nav = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/cartoes", label: "Faturas", icon: WalletCards },
  { href: "/receitas", label: "Salário e entradas", icon: TrendingUp },
  { href: "/despesas", label: "Gastos", icon: TrendingDown },
  { href: "/planejamento", label: "Planejamento", icon: CalendarClock },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false), [month, setMonth] = useState(currentMonth());
  const currentPage = nav.find(n => n.href === path)?.label || (path.startsWith("/relatorios") ? "Relatórios" : "Configurações");
  async function logout() {
    await fetch("/api/auth", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }
  return (
    <FinanceMonthContext.Provider value={{ month, setMonth }}>
      <div className="min-h-screen">
        <aside className={(open ? "translate-x-0" : "-translate-x-full") + " fixed inset-y-0 left-0 z-30 flex w-[258px] flex-col border-r p-4 transition-transform duration-200 md:translate-x-0"}
          style={{ background: "var(--sidebar)", borderColor: "var(--border)", boxShadow: "12px 0 40px #00000020" }}>
          <Link href="/dashboard" onClick={() => setOpen(false)} className="mb-8 flex items-center gap-3 rounded-xl px-2 py-3">
            <div className="flex size-11 items-center justify-center rounded-[14px] border" style={{ background: "var(--accent-soft)", color: "var(--accent)", borderColor: "#5c9bff30" }}>
              <WalletCards size={23} strokeWidth={2.1} />
            </div>
            <div><div className="text-[15px] font-bold tracking-tight">Orizon Finance</div><div className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>Gestão financeira pessoal</div></div>
          </Link>
          <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em]" style={{ color: "var(--muted)" }}>Meu dinheiro</div>
          <nav className="flex-1 space-y-1">
            {nav.map(n => {
              const Icon = n.icon, active = path === n.href;
              return <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="group relative flex items-center gap-3 rounded-xl px-3 py-[11px] text-[13px] transition-colors"
                style={{ background: active ? "var(--accent-soft)" : "transparent", color: active ? "#a8ccff" : "var(--muted)", fontWeight: active ? 650 : 500 }}>
                {active && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full" style={{ background: "var(--accent)" }} />}
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />{n.label}
              </Link>;
            })}
          </nav>
          <div className="border-t pt-3" style={{ borderColor: "var(--border)" }}>
            <Link href="/relatorios" onClick={() => setOpen(false)} className="mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors hover:bg-[var(--card2)]" style={{ color: "var(--muted)" }}><ChartNoAxesCombined size={18} strokeWidth={1.8} />Relatórios</Link>
            <Link href="/configuracoes" onClick={() => setOpen(false)} className="mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors hover:bg-[var(--card2)]" style={{ color: "var(--muted)" }}><Settings size={18} strokeWidth={1.8} />Configurações</Link>
            <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors hover:bg-[var(--card2)]" style={{ color: "var(--muted)" }}><LogOut size={18} strokeWidth={1.8} />Sair</button>
          </div>
          <div className="mt-3 rounded-xl border px-3 py-3" style={{ borderColor: "var(--border)", background: "#101a28" }}>
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>Controle financeiro</div>
            <div className="mt-1 text-xs font-medium" style={{ color: "var(--text)" }}>Seus dados, em um só lugar.</div>
          </div>
        </aside>
        {open && <button aria-label="Fechar menu" onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-black/65 backdrop-blur-sm md:hidden" />}
        <main className="min-h-screen md:pl-[258px]">
          <header className="sticky top-0 z-10 flex min-h-[72px] items-center justify-between gap-3 border-b px-4 sm:px-6 lg:px-9"
            style={{ background: "#0a0f17eF", borderColor: "var(--border)", backdropFilter: "blur(18px)" }}>
            <div className="flex min-w-0 items-center gap-3">
              <button className="flex size-9 shrink-0 items-center justify-center rounded-lg border md:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu" style={{ borderColor: "var(--border)", background: "var(--card)" }}><Menu size={19} /></button>
              <div className="min-w-0">
                <div className="hidden text-[10px] font-semibold uppercase tracking-[.14em] sm:block" style={{ color: "var(--muted)" }}>Orizon Finance</div>
                <div className="truncate text-[14px] font-semibold">{currentPage}</div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <div className="hidden text-right sm:block">
                <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>Mês de referência</p>
                <p className="text-xs capitalize" style={{ color: "var(--text)" }}>{monthFull(month)}</p>
              </div>
              <div role="group" aria-label="Selecionar mês financeiro" className="flex items-center gap-1 rounded-xl border p-1" style={{ background: "var(--sidebar)", borderColor: "var(--border)" }}>
                {[-1, 0, 1].map(o => {
                  const m = shiftMonth(currentMonth(), o), active = m === month;
                  return <button key={m} aria-pressed={active} onClick={() => setMonth(m)} className="min-w-[58px] rounded-lg px-1.5 py-2 text-[10px] transition-colors sm:min-w-[82px] sm:px-3 sm:text-[11px]"
                    style={{ background: active ? "var(--accent)" : "transparent", color: active ? "#fff" : "var(--muted)", boxShadow: active ? "0 2px 10px #5c9bff30" : "none" }}>
                    <span className="block whitespace-nowrap">{o === -1 ? "Passado" : o === 0 ? "Este mês" : "Próximo"}</span>
                    <b className="mt-0.5 block capitalize whitespace-nowrap">{monthShort(m)} {m.slice(0, 4)}</b>
                  </button>;
                })}
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8 xl:p-9">{children}</div>
        </main>
      </div>
    </FinanceMonthContext.Provider>
  );
}
