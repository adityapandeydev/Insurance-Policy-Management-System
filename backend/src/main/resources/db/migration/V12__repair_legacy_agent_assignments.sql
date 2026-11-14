-- The old demo seed could assign customers to a disabled or non-agent account.
-- Preserve valid assignments and choose an enabled agent only for invalid ones.
UPDATE customers
SET agent_id = (SELECT id FROM users WHERE role = 'ROLE_AGENT' AND enabled = true ORDER BY id LIMIT 1)
WHERE agent_id IS NULL OR EXISTS (
    SELECT 1 FROM users u WHERE u.id = customers.agent_id AND (u.role <> 'ROLE_AGENT' OR u.enabled = false)
);
