-- Orizon Finance: faturas simplificadas e renda fixa
-- Executar no schema orizon_finance. Migration aditiva: não altera tabelas existentes.
CREATE TABLE IF NOT EXISTS simple_invoices (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  bank_name VARCHAR(120) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  due_date DATE NOT NULL,
  status ENUM('pending','paid') NOT NULL DEFAULT 'pending',
  paid_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_simple_invoices_due (due_date),
  INDEX idx_simple_invoices_status (status)
);

CREATE TABLE IF NOT EXISTS fixed_income (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  description VARCHAR(150) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_day TINYINT NOT NULL DEFAULT 5,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS variable_income (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  description VARCHAR(180) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  expected_date DATE NULL,
  received_date DATE NULL,
  status ENUM('expected','received','cancelled') NOT NULL DEFAULT 'expected',
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_variable_income_date (expected_date),
  INDEX idx_variable_income_status (status)
);
