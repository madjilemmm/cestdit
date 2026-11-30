import "server-only";
import { createClient } from "@supabase/supabase-js";
import { nettoyer, SUPABASE_URL } from "./config";

/**
 * Client « tous les droits » (clé service_role).
 * `server-only` fait échouer le build si ce fichier est importé côté navigateur.
 * À utiliser uniquement après avoir vérifié qui appelle (admin, ou secret du cron).
 */
export function createAdminClient() {
  return createClient(
    SUPABASE_URL!,
    nettoyer(process.env.SUPABASE_SERVICE_ROLE_KEY),
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
