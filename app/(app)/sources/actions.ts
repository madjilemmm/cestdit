"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

const TYPES = ["article", "document_officiel", "video", "sondage", "autre"];

export async function ajouterSourceContenu(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const sujetId = texte(f, "sujet_id");
  const citation = texteOuNull(f, "citation");
  const auteur = texteOuNull(f, "auteur_citation");
  const fonction = texteOuNull(f, "fonction_auteur");
  const date = texteOuNull(f, "date_citation");
  const url = texteOuNull(f, "url");
  const titre = texte(f, "titre");
  if (!titre) return { erreur: "Donne un titre à la source (ex. « Le Monde, 12 mars »)." };
  if (url) {
    try { new URL(url); } catch { return { erreur: "Le lien doit commencer par https://" }; }
  }
  if (citation && (!auteur || !fonction || !date)) {
    return { erreur: "Une citation a besoin du nom, de la fonction et de la date de la personne. Sans ça, pas de guillemets." };
  }
  const type = TYPES.includes(texte(f, "type")) ? texte(f, "type") : "article";
  const supabase = await createClient();
  const { error } = await supabase.from("sources_contenu").insert({
    sujet_id: sujetId, type, titre, url, citation,
    auteur_citation: citation ? auteur : null, fonction_auteur: citation ? fonction : null,
    date_citation: citation ? date : null, note: texteOuNull(f, "note"),
  });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath(`/sources/${sujetId}`);
  revalidatePath("/sources");
  return { ok: "Source ajoutée." };
}

export async function supprimerSourceContenu(f: FormData) {
  await exigerProfil();
  const sujetId = texte(f, "sujet_id");
  const supabase = await createClient();
  await supabase.from("sources_contenu").delete().eq("id", texte(f, "id"));
  revalidatePath(`/sources/${sujetId}`);
  revalidatePath("/sources");
}

/** Coche / décoche « Vérifié par [moi] ». */
export async function basculerVerification(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const sujetId = texte(f, "sujet_id");
  const verifier = texte(f, "verifier") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("sujets")
    .update(verifier ? { verifie_par: profil.id, verifie_le: new Date().toISOString() } : { verifie_par: null, verifie_le: null })
    .eq("id", sujetId);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath(`/sources/${sujetId}`);
  revalidatePath("/sources");
  revalidatePath(`/sujets/${sujetId}`);
  return { ok: verifier ? "Vérifié." : "Vérification retirée.", point: verifier };
}
