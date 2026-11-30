"use server";

import { revalidatePath } from "next/cache";
import { coche, exigerProfil, messageErreur, texte, type Etat } from "@/lib/actions";
import { parisVersIso } from "@/lib/constantes";
import { createClient } from "@/lib/supabase/server";

export async function ajouterPublication(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const sujetId = texte(f, "sujet_id");
  const plateforme = texte(f, "plateforme");
  const quand = parisVersIso(texte(f, "publie_le"));
  if (!sujetId) return { erreur: "Choisis le sujet." };
  if (!["instagram", "tiktok", "youtube"].includes(plateforme)) return { erreur: "Choisis la plateforme." };
  if (!quand) return { erreur: "Choisis la date et l'heure." };
  const supabase = await createClient();
  const { error } = await supabase.from("publications").insert({
    sujet_id: sujetId, plateforme, publie_le: quand, est_couverture: coche(f, "est_couverture"),
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/calendrier");
  revalidatePath(`/sujets/${sujetId}`);
  revalidatePath("/");
  return { ok: "Publication planifiée." };
}

export async function supprimerPublication(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("publications").delete().eq("id", texte(f, "id"));
  revalidatePath("/calendrier");
  revalidatePath("/sujets/" + texte(f, "sujet_id"));
  revalidatePath("/");
}

export async function marquerEffectuee(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("publications").update({ effectuee: texte(f, "effectuee") === "true" }).eq("id", texte(f, "id"));
  revalidatePath("/calendrier");
  revalidatePath("/sujets/" + texte(f, "sujet_id"));
}
