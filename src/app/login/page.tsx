"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { WalletCards, Eye, EyeOff } from "lucide-react";

function usernameToEmail(username: string) {
  const value = username.trim().toLowerCase();
  // O usuário entra com "yago"; o identificador interno continua sendo
  // um e-mail técnico, armazenado somente no banco e nunca exibido na tela.
  return value.includes("@") ? value : `${value}@orizon.local`;
}

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.email({
        email: usernameToEmail(username),
        password,
      });
      if (result.error) {
        setError("Usuário ou senha inválidos.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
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
        <h2 className="text-lg font-semibold">Entrar na sua conta</h2>
        <p className="mb-6 mt-1 text-sm" style={{ color: "var(--muted)" }}>Acesso privado e pessoal.</p>
        <label className="mb-2 block text-sm" htmlFor="username">Usuário</label>
        <input id="username" required autoComplete="username" autoCapitalize="none" value={username} onChange={e => setUsername(e.target.value)} className="mb-4 w-full rounded-lg border px-3 py-3 outline-none" style={{ background: "var(--bg)", borderColor: "var(--border)" }} />
        <label className="mb-2 block text-sm" htmlFor="password">Senha</label>
        <div className="mb-4 flex rounded-lg border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <input id="password" required type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-3 outline-none" />
          <button type="button" onClick={() => setShow(!show)} className="px-3" aria-label={show ? "Ocultar senha" : "Mostrar senha"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        {error && <p className="mb-3 text-sm" role="alert" style={{ color: "var(--red)" }}>{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-lg py-3 font-medium disabled:opacity-60" style={{ background: "#e7e7e7", color: "#171717" }}>{busy ? "Entrando..." : "Entrar"}</button>
        <p className="mt-6 text-center text-xs" style={{ color: "var(--muted)" }}>Ambiente privado • Orizon Soluções</p>
      </form>
    </main>
  );
}
