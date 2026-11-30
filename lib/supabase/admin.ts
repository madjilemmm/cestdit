import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client « tous les droits » (clé service_role).
 * `server-only` fait échouer le build si ce fichier est importé côté navigateur.
 * À utiliser uniquement après avoir vérifié qui appelle (admin, ou secret du cron).
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
