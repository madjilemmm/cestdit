"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, nombreOuNull, texte, type Etat } from "@/lib/actions";
import { dateValide, lundiDe } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

const FORMATS = ["cestdit", "contredit", "non_dit", "oui_dit", "interdit", "predit", "cest_toi_qui_ldis"];

export async function enregistrerStats(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const jour = texte(f, "semaine");
  const plateforme = texte(f, "plateforme");
  const format = FORMATS.includes(texte(f, "format")) ? texte(f, "format") : null;
  if (!dateValide(jour)) return { erreur: "Choisis une date dans la semaine." };
  if (!["instagram", "tiktok", "youtube"].includes(plateforme)) return { erreur: "Choisis la plateforme." };
  const vues = nombreOuNull(f, "vues") ?? 0, abonnes = nombreOuNull(f, "abonnes") ?? 0, engagement = nombreOuNull(f, "engagement") ?? 0;
  if (vues < 0 || abonnes < 0 || engagement < 0) return { erreur: "Les chiffres ne peuvent pas être négatifs." };
  const semaine = lundiDe(jour); // on range toujours au lundi
  const ligne = { semaine, plateforme, format, vues: Math.round(vues), abonnes: Math.round(abonnes), engagement, saisi_par: profil.id };

  const supabase = await createClient();
  let existante = supabase.from("stats_hebdo").select("id").eq("semaine", semaine).eq("plateforme", plateforme);
  existante = format ? existante.eq("format", format) : existante.is("format", null);
  const { data: trouvee } = await existante.maybeSingle();
  const { error } = trouvee
    ? await supabase.from("stats_hebdo").update(ligne).eq("id", trouvee.id)
    : await supabase.from("stats_hebdo").insert(ligne);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/stats");
  return { ok: trouvee ? "Semaine mise à jour." : "Semaine enregistrée." };
}

export async function supprimerStats(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("stats_hebdo").delete().eq("id", texte(f, "id"));
  revalidatePath("/stats");
}
