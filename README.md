# Orizon Finance

Aplicativo privado de gestão financeira pessoal, construído com Next.js, Better Auth e TiDB Cloud.

## Funcionalidades

- Login privado por usuário e senha; cadastro público desativado.
- O usuário informa apenas o nome de usuário na tela de login. O identificador interno é convertido para um e-mail técnico e validado pelo Better Auth no banco.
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

Use um usuário TiDB com acesso apenas ao schema `orizon_finance` sempre que possível. Não coloque credenciais no repositório. As rotas de dados verificam a sessão no servidor. A autenticação desativa cadastro público e armazena senhas com hash por meio do Better Auth.

## Primeiro acesso

O nome de usuário usado na tela é independente do identificador interno de autenticação. Para o usuário `yago`, o registro de autenticação no banco precisa ter o e-mail técnico `yago@orizon.local`. A senha é definida no momento da criação desse usuário pelo administrador do banco; ela nunca deve ser gravada no código ou no GitHub.

Para preparar o banco de autenticação, execute uma vez `npm run db:migrate:auth`. Para criar o primeiro administrador, use o comando `npm run admin:create-user` em um ambiente com as variáveis do banco configuradas e informe as credenciais solicitadas pelo utilitário Better Auth. No cadastro do usuário, use o identificador interno `yago@orizon.local`. Não habilite cadastro público.

## Vercel

Configure as mesmas variáveis de ambiente na Vercel, apontando `DB_NAME` exclusivamente para `orizon_finance`. Não coloque credenciais no repositório e não configure variáveis do banco `chromebook_manager` neste projeto.

## Observação sobre dados

Os formulários leem o esquema real do banco. Campos de relacionamento são informados pelo identificador da linha relacionada. As operações de atualização de parcelamentos preservam parcelas pagas, parciais e vencidas; apenas parcelas futuras pendentes e sem pagamento podem ser recalculadas.
