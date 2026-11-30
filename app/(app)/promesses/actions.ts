"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

const STATUTS = ["tenue", "en_cours", "abandonnee", "non_tenue"];

/** Une source par ligne : « Titre | https://lien » (le lien est facultatif). */
function lireSources(brut: string): { titre: string; url: string | null }[] {
  return brut.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [titre, url] = l.split("|").map((x) => x.trim());
    return { titre: titre || url || "Source", url: url && /^https?:\/\//.test(url) ? url : /^https?:\/\//.test(titre) ? titre : null };
  });
}

export async function ajouterPromesse(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const promesse = texte(f, "promesse");
  const auteur = texte(f, "auteur");
  const date = texte(f, "date_promesse");
  if (!promesse) return { erreur: "Écris la promesse, mot pour mot si possible." };
  if (!auteur) return { erreur: "Qui l'a faite ?" };
  if (!date) return { erreur: "Quand a-t-elle été faite ?" };
  const sources = lireSources(texte(f, "sources"));
  if (sources.length === 0) return { erreur: "Ajoute au moins une source : pas de promesse sans preuve." };
  const statut = STATUTS.includes(texte(f, "statut")) ? texte(f, "statut") : "en_cours";
  const supabase = await createClient();
  const { error } = await supabase.from("promesses").insert({
    promesse, auteur, fonction_auteur: texteOuNull(f, "fonction_auteur"), date_promesse: date, statut, sources, notes: texteOuNull(f, "notes"),
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/promesses");
  return { ok: "Promesse suivie.", point: statut === "tenue" };
}

export async function changerStatutPromesse(f: FormData) {
  await exigerProfil();
  const statut = texte(f, "statut");
  if (!STATUTS.includes(statut)) return;
  const supabase = await createClient();
  await supabase.from("promesses").update({ statut }).eq("id", texte(f, "id"));
  revalidatePath("/promesses");
}

export async function supprimerPromesse(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("promesses").delete().eq("id", texte(f, "id"));
  revalidatePath("/promesses");
}
