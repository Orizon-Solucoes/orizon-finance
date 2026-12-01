# Orizon Finance

Aplicativo privado de gestão financeira pessoal, construído com Next.js, Better Auth e TiDB Cloud.

## Funcionalidades

- Login privado por usuário e senha usando o plugin oficial Username do Better Auth.
- Cadastro público desativado; usuários e senhas são criados somente pelo administrador.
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
- `BETTER_AUTH_URL` (URL pública do app)

Use um usuário TiDB com acesso apenas ao schema `orizon_finance`. Não coloque credenciais no repositório. As rotas de dados verificam a sessão no servidor. O Better Auth armazena as senhas com hash; o projeto não armazena senhas em texto puro.

## Primeiro acesso — executar uma única vez

O primeiro administrador será:

- Usuário de acesso: `yago`
- E-mail técnico interno: `yago@orizon.local` (não é usado na tela de login)
- Nome: `Yago`
- Perfil: `admin`

Com as variáveis do TiDB configuradas em um ambiente Node.js, execute nesta ordem:

1. `npm install`
2. `npm run db:migrate:auth` — cria/atualiza as tabelas do Better Auth, incluindo a coluna exclusiva de username.
3. `npm run admin:create-user` — cria o administrador e solicita a senha de forma interativa. Escolha uma senha forte com pelo menos 10 caracteres.

O comando de criação é de uso único. Não habilite cadastro público e não coloque a senha em arquivos, commits, variáveis de build ou mensagens.

## Vercel

Configure as variáveis de ambiente na Vercel, apontando `DB_NAME` exclusivamente para `orizon_finance`. O deploy não executa migrações automaticamente. Depois de criar o usuário e migrar o schema, o login estará pronto.

## Observação sobre dados

Os formulários leem o esquema real do banco. Campos de relacionamento são informados pelo identificador da linha relacionada. As operações de atualização de parcelamentos preservam parcelas pagas, parciais e vencidas; apenas parcelas futuras pendentes e sem pagamento podem ser recalculadas.
