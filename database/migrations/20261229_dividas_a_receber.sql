-- Orizon Finance: dívidas pessoais a receber (fora das faturas).
CREATE TABLE IF NOT EXISTS personal_debts (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 person_name VARCHAR(160) NOT NULL,
 description VARCHAR(200) NOT NULL,
 total_amount DECIMAL(12,2) NOT NULL,
 installment_count INT UNSIGNED NOT NULL,
 first_due_date DATE NOT NULL,
 notes TEXT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_personal_debts_created (created_at)
);
CREATE TABLE IF NOT EXISTS personal_debt_installments (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 debt_id BIGINT UNSIGNED NOT NULL,
 installment_number INT UNSIGNED NOT NULL,
 amount DECIMAL(12,2) NOT NULL,
 due_date DATE NOT NULL,
 status ENUM('pending','received') NOT NULL DEFAULT 'pending',
 received_date DATE NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_personal_debt_installment (debt_id,installment_number),
 INDEX idx_personal_debt_installments_status_due (status,due_date),
 CONSTRAINT fk_personal_debt_installments_debt FOREIGN KEY (debt_id) REFERENCES personal_debts(id) ON DELETE CASCADE
);
