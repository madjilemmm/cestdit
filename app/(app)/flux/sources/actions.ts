"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

export async function ajouterSource(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const nom = texte(f, "nom");
  const url = texte(f, "url_flux");
  if (!nom) return { erreur: "Donne un nom à la source." };
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
  } catch {
    return { erreur: "L'adresse du flux doit commencer par https://" };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("sources_flux").insert({
    nom, url_flux: url, url_site: texteOuNull(f, "url_site"), note: texteOuNull(f, "note"), actif: true,
  });
  if (error) return { erreur: error.code === "23505" ? "Ce flux est déjà dans la liste." : messageErreur(error) };
  revalidatePath("/flux/sources");
  return { ok: "Source ajoutée." };
}

export async function basculerSource(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("sources_flux").update({ actif: texte(f, "actif") === "true" }).eq("id", texte(f, "id"));
  revalidatePath("/flux/sources");
}

export async function supprimerSource(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("sources_flux").delete().eq("id", texte(f, "id"));
  revalidatePath("/flux/sources");
}
