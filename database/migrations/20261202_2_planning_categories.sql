-- Orizon Finance: categorias simples no planejamento
-- Executar selecionando o schema orizon_finance. Não altera chromebook_manager.
ALTER TABLE fixed_income ADD COLUMN category VARCHAR(60) NOT NULL DEFAULT 'Trabalho';
ALTER TABLE variable_income ADD COLUMN category VARCHAR(60) NOT NULL DEFAULT 'Serviço';
