"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

const TYPES = ["elu", "expert", "journaliste", "partenaire", "autre"];

function champs(f: FormData) {
  return {
    nom: texte(f, "nom"),
    type: TYPES.includes(texte(f, "type")) ? texte(f, "type") : "autre",
    organisation: texteOuNull(f, "organisation"), fonction: texteOuNull(f, "fonction"),
    email: texteOuNull(f, "email"), telephone: texteOuNull(f, "telephone"), notes: texteOuNull(f, "notes"),
    tags: texte(f, "tags").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20),
  };
}

export async function ajouterContact(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const c = champs(f);
  if (!c.nom) return { erreur: "Écris au moins le nom." };
  const supabase = await createClient();
  const { error } = await supabase.from("contacts").insert(c);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/contacts");
  return { ok: "Contact ajouté." };
}

export async function majContact(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const c = champs(f);
  if (!c.nom) return { erreur: "Le nom ne peut pas être vide." };
  const supabase = await createClient();
  const { error } = await supabase.from("contacts").update(c).eq("id", texte(f, "id"));
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/contacts");
  return { ok: "Contact mis à jour." };
}

export async function supprimerContact(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("contacts").delete().eq("id", texte(f, "id"));
  revalidatePath("/contacts");
}
