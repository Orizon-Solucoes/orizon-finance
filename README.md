# Orizon Finance

Aplicação web de gestão financeira pessoal, desenvolvida para centralizar receitas, despesas, cartões, faturas e indicadores do planejamento mensal.

## Funcionalidades

- Dashboard com visão consolidada do mês.
- Registro e organização de receitas e despesas.
- Categorias e fontes de renda.
- Controle de cartões de crédito, faturas e lançamentos.
- Acompanhamento de compras parceladas e valores a receber.
- Indicadores de entradas, saídas e saldo mensal.
- Controle manual de saldo disponível em contas e reserva financeira.
- Relatórios e exportação de dados em CSV.

## Tecnologias

- **Next.js**
- **React**
- **TypeScript**
- **TiDB Cloud** (compatível com MySQL)
- **mysql2**
- **pnpm**

## Executar localmente

### Pré-requisitos

- Node.js compatível com o projeto
- pnpm
- Banco TiDB/MySQL configurado para a aplicação

### Instalação

```bash
git clone https://github.com/Orizon-Solucoes/orizon-finance.git
cd orizon-finance
pnpm install
```

Crie um arquivo `.env.local` na raiz:

```dotenv
DB_HOST=SEU_HOST
DB_PORT=4000
DB_USER=SEU_USUARIO
DB_PASSWORD=SUA_SENHA
DB_NAME=orizon_finance
AUTH_SECRET=GERE_UM_SEGREDO_FORTE
```

Use as credenciais do banco destinado exclusivamente ao Orizon Finance. A aplicação valida o schema configurado e não deve ser conectada ao banco do SEICE Manager.

### Desenvolvimento

```bash
pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000).

### Outros comandos

```bash
pnpm lint
pnpm build
pnpm start
```

## Acesso e segurança

- Aplicação de uso privado, com autenticação por usuário e senha.
- O cadastro público de contas não fica disponível.
- A senha é armazenada com derivação criptográfica, não em texto puro.
- As sessões são validadas no servidor.
- Credenciais e arquivos `.env.local` não devem ser enviados ao GitHub.

O banco utilizado pelo projeto é o schema `orizon_finance`. Ele é independente do banco utilizado pelo SEICE Manager.

## Aplicação

https://orizonfinance.vercel.app/

---

Desenvolvido e mantido pela **Orizon Soluções**.
