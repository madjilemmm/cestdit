"use server";

import { revalidatePath } from "next/cache";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";

/** Une source par ligne : « Titre | https://lien » (le lien est facultatif). */
function lireSources(brut: string): { titre: string; url: string | null }[] {
  return brut.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8).map((l) => {
    const [titre, url] = l.split("|").map((x) => x.trim());
    const lien = url && /^https?:\/\//.test(url) ? url : /^https?:\/\//.test(titre) ? titre : null;
    return { titre: titre || url || "Source", url: lien };
  });
}

function champs(f: FormData) {
  return {
    question: texte(f, "question"), reponse: texte(f, "reponse"),
    argumentaire: texteOuNull(f, "argumentaire"), a_eviter: texteOuNull(f, "a_eviter"),
    categorie: texteOuNull(f, "categorie")?.slice(0, 40) ?? null, sources: lireSources(texte(f, "sources")),
  };
}

export async function ajouterFaq(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const c = champs(f);
  if (!c.question) return { erreur: "Écris la question." };
  if (!c.reponse) return { erreur: "Écris ce qu'on répond." };
  const supabase = await createClient();
  const { error } = await supabase.from("faq").insert({ ...c, created_by: profil.id });
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/faq");
  return { ok: "Ajouté à la FAQ." };
}

/** Modifier un élément de langage le remet « à vérifier » : le texte a changé. */
export async function majFaq(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const c = champs(f);
  if (!c.question || !c.reponse) return { erreur: "La question et la réponse sont obligatoires." };
  const supabase = await createClient();
  const { error } = await supabase.from("faq").update({ ...c, verifie_par: null, verifie_le: null }).eq("id", texte(f, "id"));
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/faq");
  return { ok: "Enregistré. À revérifier." };
}

export async function supprimerFaq(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  await supabase.from("faq").delete().eq("id", texte(f, "id"));
  revalidatePath("/faq");
}

/** « Vérifié » : seulement si l'élément de langage a au moins une source. */
export async function verifierFaq(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const id = texte(f, "id");
  const verifier = texte(f, "verifier") === "true";
  const supabase = await createClient();
  if (verifier) {
    const { data } = await supabase.from("faq").select("sources").eq("id", id).maybeSingle();
    if (!Array.isArray(data?.sources) || data.sources.length === 0) return { erreur: "Ajoute au moins une source avant de vérifier." };
  }
  const { error } = await supabase.from("faq").update(verifier ? { verifie_par: profil.id, verifie_le: new Date().toISOString() } : { verifie_par: null, verifie_le: null }).eq("id", id);
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/faq");
  return { ok: verifier ? "Vérifié." : "Vérification retirée.", point: verifier };
}

const SYSTEME = `Tu aides la rédaction de « C'est dit. » (média d'information politique pluraliste et indépendant pour les 16-30 ans) à préparer des ÉLÉMENTS DE LANGAGE : ce que toute l'équipe peut répondre de façon cohérente quand on lui pose une question (commentaires, messages privés, interviews).
Règles : factuel, neutre, pluraliste (tu présentes les positions sans prendre parti), aucun qualificatif sur un camp politique ou une personne, phrases courtes et simples, sans jargon (un terme technique est suivi de sa traduction).
Si un fait précis ou un chiffre n'est pas certain, écris [À VÉRIFIER] à la place plutôt que de l'inventer.
Réponds UNIQUEMENT par un JSON :
{"reponse":"2 à 3 phrases : ce qu'on dit, prêt à être répété","argumentaire":"4 puces maximum : les faits et arguments derrière, une par ligne, chacune commençant par •","a_eviter":"2 à 3 formules à ne pas employer, une par ligne, chacune commençant par •"}`;

export type BrouillonFaq = { erreur?: string; reponse?: string; argumentaire?: string; a_eviter?: string };

/** Brouillon proposé par l'IA à partir de la question. À relire, sourcer et vérifier par un humain. */
export async function proposerReponse(question: string): Promise<BrouillonFaq> {
  await exigerProfil();
  const q = question.trim().slice(0, 400);
  if (q.length < 8) return { erreur: "Écris d'abord la question." };
  const { iaConfiguree, demanderJSON, ErreurIA } = await import("@/lib/ia/client");
  if (!iaConfiguree()) return { erreur: "L'IA n'est pas branchée (voir « IA gratuite » dans le README)." };
  try {
    const { json } = await demanderJSON(SYSTEME, `QUESTION : ${q}`, { maxTokens: 900 });
    const r = json as Record<string, unknown>;
    const reponse = String(r.reponse ?? "").trim();
    if (!reponse) return { erreur: "L'IA n'a pas su répondre." };
    const lignes = (v: unknown) => (Array.isArray(v) ? v.map((x) => `• ${String(x).replace(/^•\s*/, "")}`).join("\n") : String(v ?? "").trim());
    return { reponse, argumentaire: lignes(r.argumentaire), a_eviter: lignes(r.a_eviter) };
  } catch (e) {
    return { erreur: e instanceof ErreurIA ? e.message : "L'IA n'a pas pu répondre." };
  }
}
