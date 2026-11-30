"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerProfil, messageErreur, texte, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

/** Bouton « Nouvelles idées » : refait les idées du jour tout de suite. */
export async function nouvellesIdees(): Promise<Etat> {
  await exigerProfil();
  const { genererIdees } = await import("@/lib/ia/idees");
  const r = await genererIdees(true);
  revalidatePath("/idees");
  revalidatePath("/");
  if (r.n === 0) return { erreur: r.erreur ?? "Rien à proposer pour l'instant." };
  return { ok: `${r.n} idées ${r.methode === "ia" ? "proposées par l'IA" : "simples (IA non branchée ou indisponible)"}.${r.erreur ? ` (${r.erreur})` : ""}` };
}

/** « Retenir » : l'idée devient un sujet, avec ses sources déjà attachées. */
export async function retenirIdee(f: FormData) {
  const profil = await exigerProfil();
  const id = texte(f, "id");
  const supabase = await createClient();
  const { data: idee } = await supabase.from("idees_ia").select("*").eq("id", id).maybeSingle();
  if (!idee) redirect("/idees");
  if (idee.sujet_id) redirect(`/sujets/${idee.sujet_id}`);

  const { data: sujet, error } = await supabase.from("sujets")
    .insert({ titre: idee.titre, angle: [idee.angle, idee.pourquoi ? `Pourquoi maintenant : ${idee.pourquoi}` : null].filter(Boolean).join("\n\n") || null, format: idee.format, cree_par: profil.id })
    .select("id").single();
  if (error || !sujet) { console.error("retenirIdee", messageErreur(error)); redirect("/idees"); }

  const sources = (idee.sources as { titre: string; url: string }[]) ?? [];
  if (sources.length) await supabase.from("sources_contenu").insert(sources.map((s) => ({ sujet_id: sujet.id, type: "article", titre: s.titre, url: s.url })));
  await supabase.from("idees_ia").update({ statut: "retenue", sujet_id: sujet.id }).eq("id", id);
  revalidatePath("/idees");
  revalidatePath("/sujets");
  redirect(`/sujets/${sujet.id}`);
}

export async function ecarterIdee(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("idees_ia").update({ statut: "ecartee" }).eq("id", texte(f, "id"));
  revalidatePath("/idees");
  revalidatePath("/");
}

export async function remettreIdee(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("idees_ia").update({ statut: "proposee" }).eq("id", texte(f, "id"));
  revalidatePath("/idees");
}
