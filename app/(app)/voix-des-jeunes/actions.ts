"use server";

import { revalidatePath } from "next/cache";
import { coche, exigerProfil, messageErreur, nombreOuNull, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

export async function ajouterVoix(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const prenom = texte(f, "prenom");
  const ville = texte(f, "ville");
  const parole = texte(f, "texte");
  const age = nombreOuNull(f, "age");
  if (!prenom || !ville || !parole) return { erreur: "Il faut le prénom, la ville et ce qui a été dit." };
  if (age === null || age < 10 || age > 99) return { erreur: "Indique un âge valide." };
  if (!coche(f, "autorisation_publication")) {
    return { erreur: "Sans « autorisation de publication obtenue », on n'enregistre pas la voix." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("voix_jeunes").insert({
    type: texte(f, "type") === "micro_trottoir" ? "micro_trottoir" : "temoignage",
    prenom, age: Math.round(age), ville, texte: parole, autorisation_publication: true,
    sujet_id: texteOuNull(f, "sujet_id"), created_by: profil.id,
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/voix-des-jeunes");
  return { ok: "Voix enregistrée." };
}

export async function supprimerVoix(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("voix_jeunes").delete().eq("id", texte(f, "id"));
  revalidatePath("/voix-des-jeunes");
}
