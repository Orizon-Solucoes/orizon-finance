export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7">
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Preferências e acesso ao aplicativo.
        </p>
      </div>

      <section
        className="finance-panel p-5 sm:p-6"
        aria-labelledby="settings-account-title"
      >
        <div className="flex items-start gap-4">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-xl"
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div className="min-w-0">
            <h2 id="settings-account-title" className="font-semibold">Acesso à conta</h2>
            <p className="mt-1 text-sm leading-6" style={{ color: "var(--muted)" }}>
              Sua conta é protegida por login e senha. Para encerrar sua sessão neste dispositivo, utilize a opção <strong style={{ color: "var(--text)" }}>Sair</strong> no menu lateral.
            </p>
          </div>
        </div>
      </section>

      <p className="mt-5 text-xs" style={{ color: "var(--muted)" }}>
        Não há outras preferências disponíveis no momento.
      </p>
    </div>
  );
}
