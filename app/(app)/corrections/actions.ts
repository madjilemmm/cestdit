"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

export async function ajouterCorrection(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const erreur = texte(f, "erreur");
  const correction = texte(f, "correction");
  if (!erreur) return { erreur: "Décris l'erreur." };
  if (!correction) return { erreur: "Écris la correction apportée." };
  const sujetId = texteOuNull(f, "sujet_id");
  const supabase = await createClient();
  let titre = texteOuNull(f, "contenu_titre");
  if (sujetId && !titre) {
    const { data } = await supabase.from("sujets").select("titre").eq("id", sujetId).maybeSingle();
    titre = data?.titre ?? null;
  }
  const { error } = await supabase.from("corrections").insert({
    sujet_id: sujetId, contenu_titre: titre, erreur, correction,
    date_erreur: texteOuNull(f, "date_erreur") ?? new Date().toISOString().slice(0, 10), corrigee_par: profil.id,
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/corrections");
  return { ok: "Correction inscrite au registre." };
}

export async function supprimerCorrection(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("corrections").delete().eq("id", texte(f, "id"));
  revalidatePath("/corrections");
}
