/**
 * Lecture « tolérante » de la configuration Supabase.
 *
 * Les variables NEXT_PUBLIC_* doivent être écrites en toutes lettres pour être intégrées
 * au site (pas d'accès par nom dynamique). On nettoie les erreurs de copier-coller :
 * guillemets, espaces, « / » final, ou chemin en trop (ex. https://xxx.supabase.co/rest/v1).
 */

export function nettoyer(valeur: string | undefined): string {
  return (valeur ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
}

/** Ne garde que « https://xxxx.supabase.co » : sans chemin, sans « / » final. */
function origine(valeur: string): string | undefined {
  try {
    const u = new URL(valeur);
    return u.protocol === "https:" || u.protocol === "http:" ? u.origin : undefined;
  } catch {
    return undefined;
  }
}

export const SUPABASE_URL_BRUTE = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_URL = origine(nettoyer(process.env.NEXT_PUBLIC_SUPABASE_URL));
export const SUPABASE_ANON_KEY = nettoyer(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || undefined;

/** Une adresse Supabase du cloud finit par .supabase.co (ou .supabase.in). */
export function ressembleAUnProjetSupabase(url: string | undefined): boolean {
  if (!url) return false;
  const h = new URL(url).hostname;
  return /\.supabase\.(co|in)$/.test(h) || h === "localhost" || h === "127.0.0.1";
}
