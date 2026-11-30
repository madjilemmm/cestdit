"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerProfil, messageErreur, texte, texteOuNull, type Etat } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import { nettoyerHtml } from "@/lib/flux/texte";

type Dep = { id: string; titre: string; resume: string | null; lien: string; sources_flux: { nom: string } | null };
const ids = (f: FormData) => texte(f, "ids").split(",").map((x) => x.trim()).filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 12);

async function lireDepeches(liste: string[]): Promise<Dep[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("depeches").select("id, titre, resume, lien, sources_flux(nom)").in("id", liste);
  return (data ?? []) as unknown as Dep[];
}

/** Garde tout le dossier croisé dans la bibliothèque. */
export async function enregistrerDossier(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const deps = await lireDepeches(ids(f));
  if (deps.length === 0) return { erreur: "Articles introuvables." };
  const groupe = deps.length > 1 ? randomUUID() : null;
  const supabase = await createClient();
  const { error } = await supabase.from("bibliotheque").upsert(
    deps.map((d) => ({ groupe, titre: nettoyerHtml(d.titre), url: d.lien, media: d.sources_flux?.nom ?? null, resume: d.resume, depeche_id: d.id, ajoute_par: profil.id })),
    { onConflict: "url", ignoreDuplicates: true },
  );
  if (error) return { erreur: messageErreur(error) };
  revalidatePath("/bibliotheque");
  return { ok: `${deps.length > 1 ? "Dossier gardé" : "Article gardé"} dans la bibliothèque.` };
}

/** Garde un seul article (depuis Actus du jour). */
export async function garderArticle(_p: Etat, f: FormData): Promise<Etat> {
  return enregistrerDossier(_p, f);
}

/** Le dossier devient un sujet, avec toutes ses sources attachées. */
export async function dossierEnSujet(f: FormData) {
  const profil = await exigerProfil();
  const deps = await lireDepeches(ids(f));
  if (deps.length === 0) redirect("/bibliotheque");
  const supabase = await createClient();
  const { data: sujet, error } = await supabase.from("sujets")
    .insert({ titre: nettoyerHtml(deps[0].titre).slice(0, 140), angle: `Dossier croisé : ${deps.length} médias en parlent.`, cree_par: profil.id }).select("id").single();
  if (error || !sujet) { console.error("dossierEnSujet", messageErreur(error)); redirect("/bibliotheque"); }
  await supabase.from("sources_contenu").insert(deps.map((d) => ({ sujet_id: sujet.id, type: "article", titre: `${d.sources_flux?.nom ?? "Source"} — ${nettoyerHtml(d.titre)}`.slice(0, 200), url: d.lien })));
  revalidatePath("/sujets");
  redirect(`/sujets/${sujet.id}`);
}

const COMPARAISON = `Tu aides la rédaction de « C'est dit. », média d'information politique pluraliste, à CROISER plusieurs articles de médias différents sur un même sujet.
À partir des titres et résumés fournis, réponds UNIQUEMENT par un JSON :
{"communs":["faits sur lesquels les articles s'accordent"],"differences":["ce qui change d'un média à l'autre : angle, mots choisis, chiffres, ce qui est mis en avant ou omis (cite le média)"],"a_verifier":["points à vérifier à la source avant de les reprendre"]}
Maximum 4 éléments par liste, phrases courtes. Reste factuel : aucun jugement sur un camp politique, aucun qualificatif. Si les résumés manquent, dis-le dans "a_verifier" plutôt que d'inventer.`;

/** Compare les articles d'un dossier avec l'IA : points communs, différences, à vérifier. */
export async function comparerDossier(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const { iaConfiguree, demanderJSON, ErreurIA } = await import("@/lib/ia/client");
  if (!iaConfiguree()) return { erreur: "L'IA n'est pas branchée (voir « IA gratuite » dans le README)." };
  const deps = await lireDepeches(ids(f));
  if (deps.length < 2) return { erreur: "Il faut au moins deux articles." };
  try {
    const { json } = await demanderJSON(COMPARAISON, deps.map((d, i) => `ARTICLE ${i + 1} — ${d.sources_flux?.nom ?? "Média"}\nTitre : ${nettoyerHtml(d.titre)}\nRésumé : ${d.resume ? nettoyerHtml(d.resume).slice(0, 500) : "(non fourni)"}`).join("\n\n"), { maxTokens: 900 });
    const r = json as Record<string, unknown>;
    const liste = (cle: string) => (Array.isArray(r[cle]) ? (r[cle] as unknown[]).map((x) => String(x).trim()).filter(Boolean).slice(0, 4) : []);
    const bloc = (titre: string, items: string[]) => (items.length ? `${titre}\n${items.map((x) => `• ${x}`).join("\n")}` : "");
    const texteFinal = [bloc("Ce qui est commun", liste("communs")), bloc("Ce qui change", liste("differences")), bloc("À vérifier", liste("a_verifier"))].filter(Boolean).join("\n\n");
    return texteFinal ? { ok: texteFinal } : { erreur: "L'IA n'a rien pu comparer." };
  } catch (e) {
    return { erreur: e instanceof ErreurIA ? e.message : "La comparaison a échoué." };
  }
}

export async function ajouterArticle(_p: Etat, f: FormData): Promise<Etat> {
  const profil = await exigerProfil();
  const titre = texte(f, "titre");
  const url = texte(f, "url");
  if (!titre) return { erreur: "Donne un titre." };
  try { const u = new URL(url); if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error(); } catch { return { erreur: "Le lien doit commencer par https://" }; }
  const tags = texte(f, "tags").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 10);
  const supabase = await createClient();
  const { error } = await supabase.from("bibliotheque").insert({ titre, url, media: texteOuNull(f, "media"), pourquoi: texteOuNull(f, "pourquoi"), tags, ajoute_par: profil.id });
  if (error) return { erreur: error.code === "23505" ? "Cet article est déjà dans la bibliothèque." : messageErreur(error) };
  revalidatePath("/bibliotheque");
  return { ok: "Article ajouté." };
}

export async function retirerArticle(f: FormData) {
  await exigerProfil();
  const supabase = await createClient();
  const groupe = texteOuNull(f, "groupe");
  if (groupe) await supabase.from("bibliotheque").delete().eq("groupe", groupe);
  else await supabase.from("bibliotheque").delete().eq("id", texte(f, "id"));
  revalidatePath("/bibliotheque");
}
