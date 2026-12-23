"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { WalletCards, LayoutDashboard, TrendingUp, TrendingDown, LogOut, Menu, Settings, ChartNoAxesCombined, CalendarClock, ChevronLeft, ChevronRight, PiggyBank, Sun, Moon } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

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
const nav = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/faturas", label: "Faturas", icon: WalletCards },
  { href: "/salarios", label: "Salários", icon: TrendingUp },
  { href: "/despesas", label: "Gastos", icon: TrendingDown },
  { href: "/planejamento", label: "Planejamento", icon: CalendarClock },
  { href: "/patrimonio", label: "Patrimônio financeiro", icon: PiggyBank },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false), [month, setMonth] = useState(currentMonth());
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    const saved = window.localStorage.getItem("orizon-finance-theme");
    const next = saved === "light" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("orizon-finance-theme", next);
  }
  const currentPage = nav.find(n => path === n.href || path.startsWith(n.href + "/"))?.label || (path.startsWith("/relatorios") ? "Relatórios" : path.startsWith("/patrimonio") ? "Patrimônio financeiro" : path.startsWith("/salarios") || path.startsWith("/evolucao-salarial") ? "Salários" : "Configurações");
  async function logout() {
    await fetch("/api/auth", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }
  return (
    <FinanceMonthContext.Provider value={{ month, setMonth }}>
      <div className="min-h-screen">
        <aside className={(open ? "translate-x-0" : "-translate-x-full") + " fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col border-r px-4 py-5 transition-transform duration-200 md:translate-x-0"}
          style={{ background: "var(--sidebar)", borderColor: "var(--border)", boxShadow: "12px 0 40px #00000020" }}>
          <Link href="/dashboard" onClick={() => setOpen(false)} className="mb-7 flex items-center gap-3 rounded-xl px-2 pb-5 pt-1">
            <div className="flex size-11 items-center justify-center rounded-[14px] border" style={{ background: "var(--accent-soft)", color: "var(--accent)", borderColor: "var(--accent-border)" }}>
              <WalletCards size={23} strokeWidth={2.1} />
            </div>
            <div><div className="text-[15px] font-bold tracking-tight">Orizon Finance</div><div className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>Gestão financeira pessoal</div></div>
          </Link>
          <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em]" style={{ color: "var(--muted)" }}>Menu principal</div>
          <nav className="flex-1 space-y-1">
            {nav.map(n => {
              const Icon = n.icon, active = path === n.href || path.startsWith(n.href + "/");
              return <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="group relative flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] transition-all duration-150 hover:bg-[var(--card2)]"
                aria-current={active ? "page" : undefined} style={{ background: active ? "var(--accent-soft)" : "transparent", color: active ? "var(--nav-active-text)" : "var(--muted)", fontWeight: active ? 650 : 500 }}>
                {active && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full" style={{ background: "var(--accent)" }} />}
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />{n.label}
              </Link>;
            })}
          </nav>
          <div className="border-t pt-3" style={{ borderColor: "var(--border)" }}>
            <Link href="/relatorios" onClick={() => setOpen(false)} aria-current={path.startsWith("/relatorios") ? "page" : undefined} className="mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors hover:bg-[var(--card2)]" style={{ color: path.startsWith("/relatorios") ? "var(--nav-active-text)" : "var(--muted)", background: path.startsWith("/relatorios") ? "var(--accent-soft)" : "transparent" }}><ChartNoAxesCombined size={18} strokeWidth={1.8} />Relatórios</Link>
            <Link href="/configuracoes" onClick={() => setOpen(false)} aria-current={path.startsWith("/configuracoes") ? "page" : undefined} className="mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors hover:bg-[var(--card2)]" style={{ color: path.startsWith("/configuracoes") ? "var(--nav-active-text)" : "var(--muted)", background: path.startsWith("/configuracoes") ? "var(--accent-soft)" : "transparent" }}><Settings size={18} strokeWidth={1.8} />Configurações</Link>
            <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-colors hover:bg-[var(--card2)]" style={{ color: "var(--muted)" }}><LogOut size={18} strokeWidth={1.8} />Sair</button>
          </div>
          <div className="mt-3 px-3 pt-3 text-[11px]" style={{ color: "var(--muted)" }}>Orizon Finance <span className="opacity-60">·</span> Gestão pessoal</div>
        </aside>
        {open && <button aria-label="Fechar menu" onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-black/65 backdrop-blur-sm md:hidden" />}
        <main className="min-h-screen md:pl-[248px]">
          <header className="sticky top-0 z-10 grid min-h-[76px] grid-cols-[1fr_auto_1fr] items-center gap-3 border-b px-4 sm:px-6 lg:px-9"
            style={{ background: "var(--header-bg)", borderColor: "var(--border)", backdropFilter: "blur(18px)" }}>
            <div className="flex min-w-0 items-center gap-3">
              <button className="flex size-9 shrink-0 items-center justify-center rounded-lg border md:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu" style={{ borderColor: "var(--border)", background: "var(--card)" }}><Menu size={19} /></button>
              <div className="min-w-0">
                <div className="hidden text-[10px] font-semibold uppercase tracking-[.14em] sm:block" style={{ color: "var(--muted)" }}>Orizon Finance</div>
                <div className="truncate text-[14px] font-semibold">{currentPage}</div>
              </div>
            </div>
            {path !== "/configuracoes" && path !== "/salarios" && (
              <div className="flex min-w-0 justify-center">
                <div role="group" aria-label="Selecionar mês financeiro" className="relative grid grid-cols-3 items-center gap-1 rounded-2xl border p-1 sm:gap-1.5 sm:p-1.5" style={{ background: "var(--selector-bg)", borderColor: "var(--border)", boxShadow: "inset 0 1px 0 #ffffff08" }}>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc((100%-8px)/3)] rounded-xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] sm:w-[calc((100%-12px)/3)]" style={{ transform: "translateX(100%)", background: "var(--selector-active)", border: "1px solid var(--selector-active-border)", boxShadow: "var(--selector-shadow)" }} />
                  {[-1, 0, 1].map(o => {
                    const m = shiftMonth(month, o), active = o === 0;
                    return <button key={m} aria-pressed={active} onClick={() => setMonth(m)}
                      className="group relative z-[1] flex min-w-0 items-center justify-center gap-1 rounded-xl px-1.5 py-2 transition-colors duration-200 sm:px-3 sm:py-2.5"
                      style={{ background: "transparent", color: active ? "var(--selector-active-text)" : "var(--muted)", border: "1px solid transparent", boxShadow: "none" }}>
                      {o === -1 && <ChevronLeft size={13} className="shrink-0 opacity-60" />}
                      <span className="min-w-0 text-center">
                        <span className="block text-[9px] font-medium uppercase tracking-[.09em] opacity-75 sm:text-[10px]">{o === -1 ? "Anterior" : o === 0 ? "Selecionado" : "Próximo"}</span>
                        <b className="mt-0.5 block whitespace-nowrap text-[11px] font-semibold capitalize sm:text-xs">{monthShort(m)} <span className="opacity-75">{m.slice(0, 4)}</span></b>
                      </span>
                      {o === 1 && <ChevronRight size={13} className="shrink-0 opacity-60" />}
                    </button>;
                  })}
                </div>
              </div>
            )}
            <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"} title={theme === "dark" ? "Modo claro" : "Modo escuro"} className="relative flex h-10 w-[68px] shrink-0 items-center justify-self-end rounded-full border p-1 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]" style={{ background: "var(--card2)", borderColor: "var(--border)" }}>
              <span aria-hidden="true" className="absolute left-1 top-1 flex size-8 items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]" style={{ transform: theme === "light" ? "translateX(28px)" : "translateX(0)", background: "var(--selector-active)", color: "var(--selector-active-text)", boxShadow: "0 2px 7px #00000025" }}>
                <span className="transition-all duration-300" style={{ transform: theme === "dark" ? "rotate(0deg) scale(1)" : "rotate(180deg) scale(1)" }}>{theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}</span>
              </span>
              <span className="sr-only">{theme === "dark" ? "Modo escuro" : "Modo claro"}</span>
            </button>
          </header>
          <div className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8 xl:p-9">{children}</div>
        </main>
      </div>
    </FinanceMonthContext.Provider>
  );
}
