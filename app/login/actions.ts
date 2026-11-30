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
    console.error("connexion refusée:", error.status, error.code, error.message);
    // Identifiants faux : même message pour l'email et le mot de passe (on ne dit pas lequel).
    if (error.code === "invalid_credentials" || error.code === "email_not_confirmed") {
      return {
        erreur:
          error.code === "email_not_confirmed"
            ? "Ce compte n'est pas encore confirmé. Demande à un admin de le confirmer."
            : "Email ou mot de passe incorrect. Réessaie.",
      };
    }
    // Autre cause : problème de configuration ou de réseau, pas de tes identifiants.
    return {
      erreur: `Le serveur ne répond pas comme prévu (code : ${error.code ?? error.status ?? "inconnu"}). Ce n'est probablement pas ton mot de passe : vérifie la configuration Supabase.`,
    };
  }
  return { ok: true };
}
