# Orizon Finance

Aplicativo privado de gestão financeira pessoal, construído com Next.js e TiDB Cloud.

## Acesso

- Login somente com **usuário e senha**.
- Na primeira abertura, a própria tela cria o acesso inicial; o usuário padrão sugerido é `yago`.
- Não exige e-mail, perfil ou cadastro público.
- A senha é armazenada no banco usando scrypt com salt aleatório.
- A sessão usa cookie assinado, HttpOnly e Secure em produção, com validade de sete dias.
- O primeiro acesso só pode ser criado uma vez.

## Funcionalidades

- Dashboard com receitas, despesas, saldo acumulado e fluxo dos últimos seis meses.
- Cadastro, edição, busca e exclusão de receitas, despesas, categorias e fontes de renda.
- Cartões de crédito, faturas e lançamentos.
- Parcelamentos individuais com geração de parcelas, pagamentos parciais e histórico de auditoria.
- Dívidas, contas a receber e relatórios exportáveis em CSV.
- Formulários montados a partir das colunas reais das tabelas existentes.

## Banco de dados e segurança

A aplicação aceita exclusivamente o schema `orizon_finance`. A inicialização falha se `DB_NAME` tiver outro valor. O schema `chromebook_manager` não é utilizado nem alterado por este projeto.

Configure na Vercel as variáveis `DB_HOST`, `DB_PORT` (4000), `DB_USER`, `DB_PASSWORD` e `DB_NAME` (`orizon_finance`). Opcionalmente, configure `AUTH_SECRET` com um segredo aleatório forte; se não for informado, a chave de assinatura da sessão será derivada de `DB_PASSWORD`.

Na primeira abertura, o endpoint de autenticação cria somente a tabela `app_auth`, dentro de `orizon_finance`, e insere o registro único de configuração. Nenhuma tabela financeira é alterada. A senha nunca é armazenada em texto puro. As rotas de dados verificam a assinatura e a validade da sessão no servidor.

Use um usuário TiDB com acesso apenas ao schema `orizon_finance`. Não coloque credenciais no repositório.

## Vercel

O deploy não executa migrações. A tabela de autenticação é criada automaticamente na primeira abertura do login. Depois, defina seu usuário e senha nessa tela. O cadastro inicial fica bloqueado após a criação da primeira conta.
