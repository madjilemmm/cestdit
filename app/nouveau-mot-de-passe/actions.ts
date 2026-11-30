"use server";

import { redirect } from "next/navigation";
import { LONGUEUR_MIN } from "@/lib/mot-de-passe";
import { createClient } from "@/lib/supabase/server";

export type EtatMotDePasse = { erreur?: string } | null;

export async function definirMotDePasse(_prev: EtatMotDePasse, formData: FormData): Promise<EtatMotDePasse> {
  const mdp = String(formData.get("motDePasse") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (mdp.length < LONGUEUR_MIN) return { erreur: `Choisis au moins ${LONGUEUR_MIN} caractères.` };
  if (mdp !== confirmation) return { erreur: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?erreur=lien");

  const { error } = await supabase.auth.updateUser({ password: mdp });
  if (error) return { erreur: "Ça n'a pas marché. Essaie un mot de passe plus long ou plus original." };

  redirect("/");
}
