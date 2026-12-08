-- Orizon Finance: remove o perfil financeiro legado, sem uso no aplicativo atual.
-- Faça backup do schema orizon_finance antes de executar esta migration.
-- A aplicação não consulta nem grava finance_profile; o recurso também foi removido da API.
DROP TABLE IF EXISTS finance_profile;
