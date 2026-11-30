"use server";

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/profil";
import { messageErreur, nombreOuNull, texte, type Etat } from "@/lib/actions";
import { PARAMETRES } from "@/lib/parametres";
import { createClient } from "@/lib/supabase/server";

export async function enregistrerReglages(_p: Etat, f: FormData): Promise<Etat> {
  await exigerAdmin();
  const lignes = [];
  for (const p of PARAMETRES) {
    const n = nombreOuNull(f, p.cle);
    if (n === null || n < 0) return { erreur: `« ${p.nom} » doit être un nombre positif.` };
    lignes.push({ cle: p.cle, valeur: n, description: p.aide });
  }
  const supabase = await createClient();
  const { error } = await supabase.from("parametres").upsert(lignes, { onConflict: "cle" });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/parametres");
  return { ok: "Réglages enregistrés." };
}

export async function ajouterMotCle(_p: Etat, f: FormData): Promise<Etat> {
  await exigerAdmin();
  const mot = texte(f, "mot");
  const categorie = texte(f, "categorie");
  const poids = nombreOuNull(f, "poids") ?? 1;
  const format = texte(f, "format") || null;
  if (!mot) return { erreur: "Écris le mot ou l'expression." };
  if (!["jeunes", "institutionnel", "format"].includes(categorie)) return { erreur: "Choisis une catégorie." };
  if (categorie === "format" && !format) return { erreur: "Pour un mot de format, choisis le format." };
  const supabase = await createClient();
  const { error } = await supabase.from("mots_cles").insert({
    mot, categorie, poids: Math.round(poids), format: categorie === "format" ? format : null,
  });
  if (error) return { erreur: error.code === "23505" ? "Ce mot existe déjà dans cette catégorie." : messageErreur(error) };
  revalidatePath("/parametres");
  return { ok: "Mot ajouté." };
}

export async function majMotCle(f: FormData) {
  await exigerAdmin();
  const supabase = await createClient();
  await supabase.from("mots_cles").update({
    poids: Math.round(nombreOuNull(f, "poids") ?? 1), actif: f.get("actif") === "on",
  }).eq("id", texte(f, "id"));
  revalidatePath("/parametres");
}

export async function supprimerMotCle(f: FormData) {
  await exigerAdmin();
  const supabase = await createClient();
  await supabase.from("mots_cles").delete().eq("id", texte(f, "id"));
  revalidatePath("/parametres");
}
