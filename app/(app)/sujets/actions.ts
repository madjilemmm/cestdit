"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { coche, exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

const FORMATS = ["cestdit", "contredit", "non_dit", "oui_dit", "interdit", "predit", "cest_toi_qui_ldis"];
const CONCEPTS = ["A", "B", "C"];
const PRIORITES = ["basse", "normale", "haute"];
const STATUTS = ["idee", "recherche", "script", "visuel_montage", "relecture", "valide", "publie"];

function champsSujet(f: FormData) {
  const format = texte(f, "format");
  const concept = texte(f, "concept");
  const priorite = texte(f, "priorite");
  return {
    titre: texte(f, "titre"),
    angle: texteOuNull(f, "angle"),
    format: FORMATS.includes(format) ? format : null,
    concept: CONCEPTS.includes(concept) ? concept : null,
    priorite: PRIORITES.includes(priorite) ? priorite : "normale",
    responsable_id: texteOuNull(f, "responsable_id"),
    date_prevue: texteOuNull(f, "date_prevue"),
  };
}

export async function creerSujet(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const champs = champsSujet(f);
  if (!champs.titre) return { erreur: "Donne un titre à ton sujet." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("sujets").insert({ ...champs, cree_par: profil.id }).select("id").single();
  if (error || !data) return { erreur: messageErreur(error) };
  revalidatePath("/sujets");
  revalidatePath("/pipeline");
  redirect(`/sujets/${data.id}`);
}

export async function majSujet(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const id = texte(f, "id");
  const champs = champsSujet(f);
  if (!champs.titre) return { erreur: "Le titre ne peut pas être vide." };
  const statut = texte(f, "statut");
  const bloque = coche(f, "bloque");
  const supabase = await createClient();
  const { error } = await supabase.from("sujets").update({
    ...champs,
    ...(STATUTS.includes(statut) ? { statut } : {}),
    bloque,
    motif_blocage: bloque ? texteOuNull(f, "motif_blocage") : null,
  }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath(`/sujets/${id}`);
  revalidatePath("/sujets");
  revalidatePath("/pipeline");
  return { ok: "Sujet enregistré.", point: statut === "publie" };
}

export async function supprimerSujet(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("sujets").delete().eq("id", texte(f, "id"));
  revalidatePath("/sujets");
  revalidatePath("/pipeline");
  redirect("/sujets");
}
