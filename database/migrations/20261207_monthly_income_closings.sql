-- Orizon Finance: fechamento mensal consolidado de entradas
-- Executar no schema orizon_finance antes de usar "Registrar recebimentos do mês".
CREATE TABLE IF NOT EXISTS monthly_income_closings (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  month CHAR(7) NOT NULL UNIQUE,
  payment_date DATE NOT NULL,
  fixed_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  variable_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  fixed_count INT NOT NULL DEFAULT 0,
  variable_count INT NOT NULL DEFAULT 0,
  details JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_monthly_income_closings_payment_date (payment_date)
);
