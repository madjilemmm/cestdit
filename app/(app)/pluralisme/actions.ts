"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

/** Définit la liste exacte des partis/personnalités cités dans un contenu. */
export async function majActeurs(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const sujetId = texte(f, "sujet_id");
  const ids = f.getAll("acteur").map(String).filter(Boolean);
  const supabase = await createClient();
  const { error: e1 } = await supabase.from("contenu_acteurs").delete().eq("sujet_id", sujetId);
  if (e1) return { erreur: messageErreur(e1) };
  if (ids.length > 0) {
    const { error } = await supabase.from("contenu_acteurs").insert(ids.map((acteur_id) => ({ sujet_id: sujetId, acteur_id })));
    if (error) return { erreur: messageErreur(error) };
  }
  revalidatePath("/pluralisme");
  revalidatePath(`/sujets/${sujetId}`);
  return { ok: "Citations enregistrées." };
}

export async function ajouterActeur(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const nom = texte(f, "nom");
  const type = texte(f, "type");
  if (!nom) return { erreur: "Écris le nom." };
  if (type !== "parti" && type !== "personnalite") return { erreur: "Choisis parti ou personnalité." };
  const supabase = await createClient();
  const { error } = await supabase.from("acteurs_politiques").insert({ nom, type, camp_id: texteOuNull(f, "camp_id") });
  if (error) return { erreur: error.code === "23505" ? "Ce nom existe déjà." : messageErreur(error) };
  revalidatePath("/pluralisme");
  return { ok: "Ajouté." };
}

export async function changerCamp(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("acteurs_politiques").update({ camp_id: texteOuNull(f, "camp_id") }).eq("id", texte(f, "id"));
  revalidatePath("/pluralisme");
}

export async function supprimerActeur(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("acteurs_politiques").delete().eq("id", texte(f, "id"));
  revalidatePath("/pluralisme");
}

export async function ajouterCamp(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const nom = texte(f, "nom");
  if (!nom) return { erreur: "Écris le nom du camp." };
  const supabase = await createClient();
  const { data: dernier } = await supabase.from("camps").select("ordre").order("ordre", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("camps").insert({ nom, ordre: (dernier?.ordre ?? 0) + 1 });
  if (error) return { erreur: error.code === "23505" ? "Ce camp existe déjà." : messageErreur(error) };
  revalidatePath("/pluralisme");
  return { ok: "Camp ajouté." };
}

/** Lance l'analyse des sujets pas encore notés (ou modifiés depuis). */
export async function analyserMaintenant(): Promise<Etat> {
  await exigerProfil();
  const { analyserEnAttente } = await import("@/lib/ia/pluralisme");
  const r = await analyserEnAttente(8);
  revalidatePath("/pluralisme");
  revalidatePath("/");
  if (r.analyses === 0 && r.erreurs.length > 0) return { erreur: r.erreurs[0] };
  return { ok: r.analyses === 0 ? "Tout est déjà à jour." : `${r.analyses} sujet${r.analyses > 1 ? "s" : ""} analysé${r.analyses > 1 ? "s" : ""}.` + (r.erreurs.length ? ` (${r.erreurs[0]})` : "") };
}

/** Efface la note d'un sujet et la refait. */
export async function relancerAnalyse(f: FormData) {
  await exigerProfil();
  const id = texte(f, "id");
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const { analyserSujet } = await import("@/lib/ia/pluralisme");
  await createAdminClient().from("analyses_pluralisme").delete().eq("sujet_id", id);
  await analyserSujet(id);
  revalidatePath("/pluralisme");
}

/** Corrige à la main la note d'un contenu (elle prime sur l'IA). « auto » = revenir à la note de l'IA. */
export async function corrigerOrientation(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const id = texte(f, "id");
  const choix = texte(f, "note");
  const valeur = choix === "auto" ? null : Number(choix);
  if (valeur !== null && (!Number.isFinite(valeur) || valeur < -2 || valeur > 2)) return { erreur: "Choisis une orientation." };
  const supabase = await createClient();
  const { error } = await supabase.from("analyses_pluralisme").update({ score_manuel: valeur }).eq("sujet_id", id);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/pluralisme");
  revalidatePath("/");
  return { ok: "Corrigé." };
}
