-- Orizon Finance: Patrimônio Financeiro
-- Saldos manuais agregados; não altera receitas, despesas ou cálculo mensal.
CREATE TABLE IF NOT EXISTS patrimonio_financeiro (
  id TINYINT NOT NULL PRIMARY KEY,
  saldo_conta DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  reserva_financeira DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
INSERT INTO patrimonio_financeiro (id,saldo_conta,reserva_financeira)
VALUES (1,0.00,0.00)
ON DUPLICATE KEY UPDATE id=VALUES(id);
