"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

const PLATEFORMES = ["tiktok", "instagram", "youtube", "x", "autre"];

/** Relit Google Trends et le fediverse tout de suite. */
export async function actualiserTendances(): Promise<Etat> {
  await exigerProfil();
  const { rafraichirTendances } = await import("@/lib/veille/refresh");
  const r = await rafraichirTendances(true);
  revalidatePath("/veille");
  revalidatePath("/");
  const pannes = r.sources.filter((s) => !s.ok).map((s) => s.nom);
  if (r.enregistrees === 0) return { erreur: "Aucune tendance lue pour l'instant. Réessaie dans un instant." };
  return { ok: `${r.enregistrees} tendances à jour.${pannes.length ? ` (${pannes.join(", ")} n'a pas répondu.)` : ""}` };
}

/** Une tendance repérée à la main (TikTok, Instagram, YouTube, X : pas de source publique gratuite). */
export async function noterTendance(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const libelle = texte(f, "libelle");
  const plateforme = texte(f, "plateforme");
  const url = texteOuNull(f, "url");
  if (!libelle) return { erreur: "Écris la tendance (un sujet, un hashtag, un son…)." };
  if (!PLATEFORMES.includes(plateforme)) return { erreur: "Choisis la plateforme." };
  if (url) { try { new URL(url); } catch { return { erreur: "Le lien doit commencer par https://" }; } }
  const supabase = await createClient();
  const jour = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
  const { error } = await supabase.from("tendances").upsert(
    { plateforme, libelle, url, detail: texteOuNull(f, "detail"), rang: null, volume: null, origine: "manuel", jour, ajoute_par: profil.id, recupere_le: new Date().toISOString() },
    { onConflict: "plateforme,libelle,jour" },
  );
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/veille");
  return { ok: "Tendance notée." };
}

export async function retirerTendance(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("tendances").delete().eq("id", texte(f, "id")).eq("origine", "manuel");
  revalidatePath("/veille");
}

/** « Faire un sujet » depuis une tendance. */
export async function tendanceEnSujet(f: FormData) {
  const profil = await exigerProfil();
  const titre = texte(f, "libelle").replace(/^#/, "").slice(0, 140);
  const url = texteOuNull(f, "url");
  const detail = texteOuNull(f, "detail");
  const supabase = await createClient();
  const { data: sujet, error } = await supabase.from("sujets")
    .insert({ titre, angle: `Tendance repérée : ${texte(f, "plateformes")}.${detail ? ` Actu liée : ${detail}` : ""}`, cree_par: profil.id })
    .select("id").single();
  if (error || !sujet) { console.error("tendanceEnSujet", messageErreur(error)); redirect("/veille"); }
  if (url) await supabase.from("sources_contenu").insert({ sujet_id: sujet.id, type: "article", titre: detail ?? titre, url });
  revalidatePath("/sujets");
  redirect(`/sujets/${sujet.id}`);
}
