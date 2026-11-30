"use server";

import { createClient } from "@/lib/supabase/server";

export type EtatConnexion = { ok?: boolean; erreur?: string } | null;

export async function connexion(_prev: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const motDePasse = String(formData.get("motDePasse") ?? "");

  if (!email || !motDePasse) {
    return { erreur: "Remplis ton email et ton mot de passe." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });

  if (error) {
    // Même message dans tous les cas : on ne dit pas si c'est l'email ou le mot de passe.
    return { erreur: "Email ou mot de passe incorrect. Réessaie." };
  }
  return { ok: true };
}
