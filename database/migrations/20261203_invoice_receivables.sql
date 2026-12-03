-- Orizon Finance: valores a receber vinculados às faturas
-- Executar no schema orizon_finance. Mantém dados existentes.
CREATE TABLE IF NOT EXISTS invoice_receivables (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  invoice_id BIGINT NOT NULL,
  person_name VARCHAR(150) NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  status ENUM('pending','received') NOT NULL DEFAULT 'pending',
  received_date DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_invoice_receivables_invoice (invoice_id),
  INDEX idx_invoice_receivables_status (status),
  CONSTRAINT fk_invoice_receivables_invoice FOREIGN KEY (invoice_id)
    REFERENCES simple_invoices(id) ON DELETE CASCADE
);
