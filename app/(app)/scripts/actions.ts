"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

export async function enregistrerScript(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const sujetId = texte(f, "sujet_id");
  const lu = texte(f, "modifie_le"); // la version qu'on a ouverte
  const supabase = await createClient();

  const { data: actuel } = await supabase.from("scripts").select("id, modifie_le").eq("sujet_id", sujetId).maybeSingle();
  if (actuel && lu && new Date(actuel.modifie_le).getTime() !== new Date(lu).getTime()) {
    return { erreur: "(Exclamations sur de nombreux bancs.) Quelqu'un a modifié ce script pendant que tu écrivais. Copie ton texte, recharge la page, puis recolle." };
  }
  const corps = {
    ils_lont_dit: String(f.get("ils_lont_dit") ?? ""),
    on_texplique: String(f.get("on_texplique") ?? ""),
    cest_dit: String(f.get("cest_dit") ?? ""),
    modifie_par: profil.id,
  };
  const { error } = actuel
    ? await supabase.from("scripts").update(corps).eq("id", actuel.id)
    : await supabase.from("scripts").insert({ sujet_id: sujetId, ...corps });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath(`/scripts/${sujetId}`);
  revalidatePath("/scripts");
  return { ok: "Script enregistré." };
}
