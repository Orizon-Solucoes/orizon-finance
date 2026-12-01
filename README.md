# Orizon Finance

Aplicativo privado de gestão financeira pessoal, construído com Next.js, Better Auth e TiDB Cloud.

## Funcionalidades

- Login privado por e-mail e senha; cadastro público desativado.
- Sessões de sete dias, cookies seguros em produção e limitação de tentativas de autenticação.
- Dashboard com receitas, despesas, saldo acumulado e fluxo dos últimos seis meses.
- Cadastro, edição, busca e exclusão de receitas, despesas, categorias e fontes de renda.
- Cartões de crédito, faturas e lançamentos.
- Parcelamentos individuais com geração de parcelas, pagamentos parciais e histórico de auditoria.
- Dívidas, contas a receber e relatórios exportáveis em CSV.
- Formulários montados a partir das colunas reais das tabelas existentes.

## Banco de dados e segurança

A aplicação aceita exclusivamente o schema `orizon_finance`. A inicialização falha se `DB_NAME` tiver outro valor. O schema `chromebook_manager` não é utilizado nem alterado por este projeto.

Configure as variáveis abaixo no ambiente local e na Vercel:

- `DB_HOST`
- `DB_PORT` (4000)
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME` (`orizon_finance`)
- `BETTER_AUTH_SECRET` (segredo aleatório com pelo menos 32 caracteres)
- `BETTER_AUTH_URL` (URL pública do app; localmente `http://localhost:3000`)

Use um usuário TiDB com acesso apenas ao schema `orizon_finance` sempre que possível. Não coloque credenciais no repositório e nunca use a senha do banco no código. As rotas de dados verificam a sessão no servidor. A autenticação desativa cadastro público e armazena senhas por meio do Better Auth.

## Configuração local

1. Instale Node.js 22 ou superior.
2. Copie `.env.example` para `.env.local` e preencha as variáveis com as credenciais do TiDB.
3. Execute `npm install`.
4. Execute `npm run db:migrate:auth` uma vez para criar as tabelas próprias da autenticação no schema `orizon_finance`.
5. Execute `npm run admin:create-user` para criar o primeiro usuário administrador. A senha é solicitada no terminal e não é gravada no repositório.
6. Execute `npm run dev` e acesse `http://localhost:3000`.

## Vercel

Configure as mesmas variáveis de ambiente na Vercel, apontando `DB_NAME` exclusivamente para `orizon_finance`. Não configure variáveis de migração na Vercel e não coloque credenciais do banco `chromebook_manager` neste projeto.

## Observação sobre dados

Os formulários leem o esquema real do banco. Campos de relacionamento são informados pelo identificador da linha relacionada. As operações de atualização de parcelamentos preservam parcelas pagas, parciais e vencidas; apenas parcelas futuras pendentes e sem pagamento podem ser recalculadas.
