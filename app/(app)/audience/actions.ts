"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

export async function ajouterQuestion(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const question = texte(f, "texte");
  if (!question) return { erreur: "Écris la question." };
  const lien = texteOuNull(f, "lien");
  if (lien) { try { new URL(lien); } catch { return { erreur: "Le lien doit commencer par https://" }; } }
  const pf = texte(f, "plateforme");
  const supabase = await createClient();
  const { error } = await supabase.from("questions_audience").insert({
    texte: question, plateforme: ["instagram", "tiktok", "youtube"].includes(pf) ? pf : null,
    pseudo: texteOuNull(f, "pseudo"), lien, created_by: profil.id,
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/audience");
  return { ok: "Question ajoutée." };
}

export async function changerStatutQuestion(f: FormData) {
  await exigerProfil();
  const statut = texte(f, "statut");
  if (!["nouvelle", "traitee", "ecartee"].includes(statut)) return;
  const supabase = await createClient();
  await supabase.from("questions_audience").update({ statut }).eq("id", texte(f, "id"));
  revalidatePath("/audience");
}

/** « Transformer en sujet » : la question devient l'angle d'un nouveau sujet. */
export async function questionEnSujet(f: FormData) {
  const profil = await exigerProfil();
  const id = texte(f, "id");
  const supabase = await createClient();
  const { data: q } = await supabase.from("questions_audience").select("id, texte, lien, sujet_id").eq("id", id).maybeSingle();
  if (!q) redirect("/audience");
  if (q.sujet_id) redirect(`/sujets/${q.sujet_id}`);
  const titre = q.texte.length > 90 ? `${q.texte.slice(0, 87).trim()}…` : q.texte;
  const { data: sujet, error } = await supabase.from("sujets").insert({
    titre, angle: `Question de l'audience : « ${q.texte} »`, format: "cest_toi_qui_ldis", cree_par: profil.id,
  }).select("id").single();
  if (error || !sujet) { console.error("questionEnSujet", messageErreur(error)); redirect("/audience"); }
  await supabase.from("questions_audience").update({ statut: "traitee", sujet_id: sujet.id }).eq("id", id);
  revalidatePath("/audience");
  redirect(`/sujets/${sujet.id}`);
}
