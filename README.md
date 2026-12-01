# Orizon Finance

Aplicativo privado de gestão financeira pessoal, construído com Next.js, Better Auth e TiDB Cloud.

## Acesso

- A tela de login solicita somente **usuário e senha**.
- O usuário inicial é `yago`.
- Não existe campo de e-mail, nome ou perfil na tela de acesso.
- O cadastro público permanece desativado.
- A senha é armazenada com hash seguro pelo Better Auth, nunca em texto puro.
- Sessões de sete dias, cookies seguros em produção e limitação de tentativas de autenticação.

O Better Auth exige campos técnicos internos para o registro da conta. O identificador técnico de e-mail é gerado internamente e não é solicitado nem utilizado para entrar no sistema. O papel interno é apenas compatibilidade da criação inicial e não representa uma tela ou cadastro de perfil.

## Funcionalidades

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
- `BETTER_AUTH_URL` (URL pública do app)

Use um usuário TiDB com acesso apenas ao schema `orizon_finance`. Não coloque credenciais no repositório. As rotas de dados verificam a sessão no servidor.

## Inicialização única do acesso

As tabelas de autenticação ainda precisam ser criadas no banco. Depois de configurar as variáveis do TiDB em um ambiente Node.js, execute:

1. `npm install`
2. `npm run db:migrate:auth` — cria as tabelas necessárias para autenticação e o campo de usuário.
3. `npm run admin:create-user` — cria o acesso inicial `yago` e solicita a senha de forma interativa. Use uma senha forte com pelo menos 10 caracteres.

O comando de criação é de uso único. Não habilite cadastro público e não coloque a senha em arquivos, commits, variáveis de build ou mensagens.

## Vercel

Configure as variáveis de ambiente na Vercel, apontando `DB_NAME` exclusivamente para `orizon_finance`. O deploy não executa migrações automaticamente. Depois de criar as tabelas e o usuário inicial, o login estará pronto.

## Observação sobre dados

Os formulários leem o esquema real do banco. Campos de relacionamento são informados pelo identificador da linha relacionada. As operações de atualização de parcelamentos preservam parcelas pagas, parciais e vencidas; apenas parcelas futuras pendentes e sem pagamento podem ser recalculadas.
