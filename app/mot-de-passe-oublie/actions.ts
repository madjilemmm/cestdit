"use server";

import { createClient } from "@/lib/supabase/server";

export type EtatOubli = { envoye?: boolean; erreur?: string } | null;

export async function demanderReinitialisation(_prev: EtatOubli, formData: FormData): Promise<EtatOubli> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return { erreur: "Écris une adresse email valide." };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email);

  // Toujours la même réponse : on ne révèle pas qui fait partie de l'équipe.
  return { envoye: true };
}
