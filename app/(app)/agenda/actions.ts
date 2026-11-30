"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { parisVersIso } from "@/lib/constantes";
import { createClient } from "@/lib/supabase/server";

const TYPES = ["vote", "debat", "election", "echeance", "autre"];

export async function ajouterEvenement(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const titre = texte(f, "titre");
  const debut = parisVersIso(texte(f, "date_debut"));
  const finTexte = texte(f, "date_fin");
  const fin = finTexte ? parisVersIso(finTexte) : null;
  if (!titre) return { erreur: "Donne un titre à l'événement." };
  if (!debut) return { erreur: "Choisis la date et l'heure." };
  if (fin && fin < debut) return { erreur: "La fin ne peut pas être avant le début." };
  const lien = texteOuNull(f, "lien");
  if (lien) { try { new URL(lien); } catch { return { erreur: "Le lien doit commencer par https://" }; } }
  const type = TYPES.includes(texte(f, "type")) ? texte(f, "type") : "autre";
  const supabase = await createClient();
  const { error } = await supabase.from("agenda").insert({
    titre, type, date_debut: debut, date_fin: fin, lieu: texteOuNull(f, "lieu"), lien,
    description: texteOuNull(f, "description"), origine: "manuel", created_by: profil.id,
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/agenda");
  revalidatePath("/");
  return { ok: "Date ajoutée à l'agenda." };
}

export async function supprimerEvenement(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("agenda").delete().eq("id", texte(f, "id"));
  revalidatePath("/agenda");
  revalidatePath("/");
}
