-- Optimistic versions protect against stale policy edits and competing claim decisions.
ALTER TABLE policies ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE claims ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_customers_agent_id ON customers(agent_id);
CREATE INDEX IF NOT EXISTS idx_claims_policy_status ON claims(policy_id, status);
