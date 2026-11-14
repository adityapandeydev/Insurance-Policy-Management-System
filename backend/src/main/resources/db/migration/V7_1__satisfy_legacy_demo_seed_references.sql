-- V8 and V10 shipped with references to customer 6 and user 12 that were
-- previously created manually. Supply missing demo prerequisites without
-- changing the checksums of migrations already installed in existing databases.
-- Existing records are never overwritten. The compatibility agent cannot log in.
DO $$
DECLARE demo_user_id BIGINT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM customers WHERE id = 6) THEN
        INSERT INTO users (email, password, first_name, last_name, role, enabled)
        VALUES ('legacy.demo.customer@insurance.example',
                '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
                'Demo', 'Customer', 'ROLE_CUSTOMER', true)
        ON CONFLICT (email) DO NOTHING;
        SELECT id INTO demo_user_id FROM users WHERE email = 'legacy.demo.customer@insurance.example';
        INSERT INTO customers (id, user_id, phone_number, address, date_of_birth)
        VALUES (6, demo_user_id, '9876543215', 'Demo customer address', '1990-05-15');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM users WHERE id = 12) THEN
        INSERT INTO users (id, email, password, first_name, last_name, role, enabled)
        VALUES (12, 'legacy.seed.agent@insurance.example',
                '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
                'Legacy', 'Seed Agent', 'ROLE_AGENT', false);
    END IF;
END $$;

-- Explicit IDs must not cause future generated IDs to collide or rewind a sequence.
SELECT setval(pg_get_serial_sequence('users', 'id'), GREATEST((SELECT MAX(id) FROM users), (SELECT last_value FROM users_id_seq)));
SELECT setval(pg_get_serial_sequence('customers', 'id'), GREATEST((SELECT MAX(id) FROM customers), (SELECT last_value FROM customers_id_seq)));
