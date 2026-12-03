-- Run as the schema owner after migrate deploy. Create sisfor_runtime via SQL as a dedicated LOGIN role first.
BEGIN;

GRANT USAGE ON SCHEMA public TO sisfor_runtime;
REVOKE ALL ON "Booking", "LabGallery", "GalleryUpload", "NotificationSettings",
  "RateLimitBucket", "AuditEvent", "User", "_prisma_migrations" FROM sisfor_runtime;

GRANT SELECT, INSERT, UPDATE, DELETE ON "Booking", "RateLimitBucket" TO sisfor_runtime;
GRANT SELECT, INSERT, DELETE ON "LabGallery", "GalleryUpload" TO sisfor_runtime;
GRANT SELECT, INSERT, UPDATE ON "NotificationSettings" TO sisfor_runtime;
GRANT INSERT ON "AuditEvent" TO sisfor_runtime;
REVOKE ALL ON "AdminAccount", "AdminOtpUse", "AdminSession" FROM sisfor_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON "AdminAccount" TO sisfor_runtime;
GRANT SELECT, INSERT, UPDATE ON "AdminOtpUse" TO sisfor_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON "AdminSession" TO sisfor_runtime;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'sisfor_runtime' AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
  ) OR EXISTS (
    SELECT 1 FROM pg_auth_members WHERE member = 'sisfor_runtime'::regrole
  ) OR EXISTS (
    SELECT 1 FROM pg_class JOIN pg_namespace ON relnamespace = pg_namespace.oid
    WHERE nspname = 'public' AND relowner = 'sisfor_runtime'::regrole
  ) OR has_schema_privilege('sisfor_runtime', 'public', 'CREATE')
    OR has_table_privilege('sisfor_runtime', '"AuditEvent"', 'SELECT, UPDATE, DELETE, TRUNCATE')
    OR has_table_privilege('sisfor_runtime', '"User"', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE')
    OR has_table_privilege('sisfor_runtime', '"_prisma_migrations"', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE') THEN
    RAISE EXCEPTION 'sisfor_runtime must be a dedicated non-owner role with only the application grants';
  END IF;
END
$$;

COMMIT;
