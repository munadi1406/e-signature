-- Harden RLS: remove public SELECT/INSERT policies so all public operations
-- go strictly through Next.js server routes using SUPABASE_SERVICE_ROLE_KEY.

DROP POLICY IF EXISTS "Public verification access" ON documents;
DROP POLICY IF EXISTS "Anyone can insert verification" ON document_verifications;
