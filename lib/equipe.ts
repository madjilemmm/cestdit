import type { SupabaseClient } from "@supabase/supabase-js";

export type Membre = { id: string; nom: string };

/** Les membres de l'équipe (pour choisir un responsable). */
export async function listerMembres(supabase: SupabaseClient): Promise<Membre[]> {
  const { data } = await supabase.from("profiles").select("id, nom, email").order("created_at");
  return (data ?? []).map((m) => ({ id: m.id as string, nom: ((m.nom as string | null)?.trim() || (m.email as string).split("@")[0]) }));
}
