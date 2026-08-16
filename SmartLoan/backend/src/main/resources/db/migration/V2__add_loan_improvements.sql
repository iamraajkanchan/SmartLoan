-- IMPROVEMENT: V2 migration — add new columns introduced in improved version

ALTER TABLE loans
    ADD COLUMN IF NOT EXISTS purpose      VARCHAR(500)     NULL,
    ADD COLUMN IF NOT EXISTS approved_at  DATETIME(6)      NULL,
    ADD COLUMN IF NOT EXISTS closed_at    DATETIME(6)      NULL;

-- IMPROVEMENT: index on status for fast admin dashboard queries
CREATE INDEX IF NOT EXISTS idx_loan_status ON loans (status);
CREATE INDEX IF NOT EXISTS idx_loan_borrower ON loans (borrower_id);
CREATE INDEX IF NOT EXISTS idx_emi_loan ON loan_emis (loan_id);
CREATE INDEX IF NOT EXISTS idx_emi_status_due ON loan_emis (status, due_date);

-- IMPROVEMENT: support REJECTED as a valid loan status
-- (MySQL ENUM change — if using Hibernate validate mode you must update the column)
-- For MySQL:
-- ALTER TABLE loans MODIFY COLUMN status ENUM('PENDING','ACTIVE','CLOSED','REJECTED') NOT NULL DEFAULT 'PENDING';

-- IMPROVEMENT: index audit logs for faster lookup by entity
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs (entity, entity_id);
