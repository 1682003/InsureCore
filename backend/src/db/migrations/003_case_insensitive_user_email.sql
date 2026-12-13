-- Enforce case-insensitive email uniqueness within each tenant.
-- Existing duplicate data is checked before index creation.

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM users
        GROUP BY tenant_id, LOWER(email)
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Cannot create case-insensitive unique email index: duplicate emails exist.';
    END IF;
END
$$;

CREATE UNIQUE INDEX users_tenant_email_lower_uidx
    ON users (tenant_id, LOWER(email));