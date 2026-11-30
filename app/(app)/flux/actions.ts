"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerProfil, messageErreur, texte, type Etat } from "@/lib/actions";
import { rafraichirFlux } from "@/lib/flux/refresh";
import { createClient } from "@/lib/supabase/server";

/** Bouton « Actualiser » : lance la lecture des flux maintenant. */
export async function actualiser(): Promise<Etat> {
  await exigerProfil();
  try {
    const r = await rafraichirFlux();
    const enPanne = r.sources.filter((s) => !s.ok);
    revalidatePath("/flux");
    revalidatePath("/");
    const base =
      r.nouvelles === 0
        ? "Rien de nouveau pour l'instant."
        : `${r.nouvelles} nouvelle${r.nouvelles > 1 ? "s" : ""} dépêche${r.nouvelles > 1 ? "s" : ""}.`;
    const pannes = enPanne.length ? ` ${enPanne.length} source${enPanne.length > 1 ? "s" : ""} n'${enPanne.length > 1 ? "ont" : "a"} pas répondu (${enPanne.map((s) => s.nom).join(", ")}).` : "";
    return { ok: base + pannes };
  } catch (e) {
    console.error("actualiser", e);
    return { erreur: "La lecture des flux a échoué. Réessaie dans un instant." };
  }
}

async function changerStatut(id: string, statut: "nouvelle" | "ignoree" | "veille") {
  const supabase = await createClient();
  await supabase.from("depeches").update({ statut }).eq("id", id);
  revalidatePath("/flux");
  revalidatePath("/");
}

export async function ignorer(f: FormData) { await exigerProfil(); await changerStatut(texte(f, "id"), "ignoree"); }
export async function mettreEnVeille(f: FormData) { await exigerProfil(); await changerStatut(texte(f, "id"), "veille"); }
export async function remettreAuFlux(f: FormData) { await exigerProfil(); await changerStatut(texte(f, "id"), "nouvelle"); }

/** Change le format suggéré (et retient que c'est un choix manuel : le score ne l'écrasera plus). */
export async function changerFormat(f: FormData) {
  await exigerProfil();
  const id = texte(f, "id");
  const format = texte(f, "format") || null;
  const supabase = await createClient();
  await supabase.from("depeches").update({ format_suggere: format, format_manuel: true }).eq("id", id);
  revalidatePath("/flux");
}

/** « Transformer en sujet » : crée un sujet pré-rempli, avec le lien en source. */
export async function transformer(f: FormData) {
  const profil = await exigerProfil();
  const id = texte(f, "id");
  const supabase = await createClient();

  const { data: d } = await supabase
    .from("depeches")
    .select("id, titre, lien, format_suggere, sujet_id, sources_flux(nom)")
    .eq("id", id)
    .single();
  if (!d) redirect("/flux");
  if (d.sujet_id) redirect(`/sujets/${d.sujet_id}`);

  const { data: sujet, error } = await supabase
    .from("sujets")
    .insert({ titre: d.titre, format: d.format_suggere, depeche_id: d.id, cree_par: profil.id })
    .select("id")
    .single();
  if (error || !sujet) {
    console.error("transformer", messageErreur(error));
    redirect("/flux");
  }
  const source = (d.sources_flux as unknown as { nom: string } | null)?.nom;
  await supabase.from("sources_contenu").insert({
    sujet_id: sujet.id, type: "article", titre: source ? `${source} — ${d.titre}` : d.titre, url: d.lien,
  });
  await supabase.from("depeches").update({ statut: "transformee", sujet_id: sujet.id }).eq("id", d.id);
  revalidatePath("/flux");
  redirect(`/sujets/${sujet.id}`);
}
