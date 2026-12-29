"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WalletCards, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("yago");
  const [password, setPassword] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          const code = typeof data.code === "string" ? data.code : "HTTP_" + response.status;
          throw new Error("Falha na consulta ao banco (" + code + ").");
        }
        setSetupRequired(Boolean(data.setupRequired));
      })
      .catch((err) => setError(err.message || "Falha ao verificar o acesso."))
      .finally(() => setChecking(false));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password,
          mode: setupRequired ? "setup" : "login",
          ...(setupRequired ? { setupSecret } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Não foi possível entrar.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao serviço. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-5">
      <form onSubmit={submit} className="w-full max-w-[410px] rounded-2xl border p-8" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl p-3" style={{ background: "var(--card2)" }}><WalletCards size={25} /></div>
          <div>
            <h1 className="text-xl font-semibold">Orizon Finance</h1>
            <p className="text-sm" style={{ color: "var(--muted)" }}>Sua vida financeira, organizada.</p>
          </div>
        </div>
        <h2 className="text-lg font-semibold">{setupRequired ? "Criar acesso inicial" : "Entrar na sua conta"}</h2>
        <p className="mb-6 mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {setupRequired ? "Informe a chave de ativação fornecida pelo administrador para criar o acesso privado." : "Acesso privado e pessoal. A sessão expira diariamente à meia-noite (horário de Brasília)."}
        </p>
        <label className="mb-2 block text-sm" htmlFor="username">Usuário</label>
        <input id="username" required minLength={3} maxLength={30} autoComplete="username" autoCapitalize="none" value={username} onChange={e => setUsername(e.target.value)} className="mb-4 w-full rounded-lg border px-3 py-3 outline-none" style={{ background: "var(--bg)", borderColor: "var(--border)" }} />
        {setupRequired && (
          <>
            <label className="mb-2 block text-sm" htmlFor="setupSecret">Chave de ativação</label>
            <input id="setupSecret" required type="password" autoComplete="off" value={setupSecret} onChange={e => setSetupSecret(e.target.value)} className="mb-4 w-full rounded-lg border px-3 py-3 outline-none" style={{ background: "var(--bg)", borderColor: "var(--border)" }} />
          </>
        )}
        <label className="mb-2 block text-sm" htmlFor="password">Senha</label>
        <div className="mb-4 flex rounded-lg border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <input id="password" required minLength={10} type={show ? "text" : "password"} autoComplete={setupRequired ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-3 outline-none" />
          <button type="button" onClick={() => setShow(!show)} className="px-3" aria-label={show ? "Ocultar senha" : "Mostrar senha"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        {setupRequired && <p className="mb-4 text-xs" style={{ color: "var(--muted)" }}>Use uma senha forte com pelo menos 10 caracteres. Ela será armazenada protegida no banco.</p>}
        {error && <p className="mb-3 text-sm" role="alert" style={{ color: "var(--red)" }}>{error}</p>}
        <button type="submit" disabled={busy || checking} className="finance-primary w-full rounded-lg py-3 font-medium disabled:opacity-60">
          {checking ? "Verificando..." : busy ? "Aguarde..." : setupRequired ? "Criar acesso" : "Entrar"}
        </button>
        <p className="mt-6 text-center text-xs" style={{ color: "var(--muted)" }}>Ambiente privado • Orizon Soluções</p>
      </form>
    </main>
  );
}
