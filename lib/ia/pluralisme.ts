import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { normaliser } from "@/lib/flux/texte";
import { demanderJSON, ErreurIA, iaConfiguree } from "./client";

const SYSTEME = `Tu es relecteur·se éditorial·e pour « C'est dit. », un média d'information politique pluraliste et indépendant destiné aux 16-30 ans.
Ta mission : mesurer l'ÉQUILIBRE POLITIQUE DU TRAITEMENT d'un contenu, pour que l'équipe reste au centre et pluraliste.
Tu ne juges NI le sujet, NI les personnes, NI les partis. Tu évalues le traitement : choix des mots, cadrage, arguments mis en avant ou omis, voix citées, place donnée à chaque camp.

Échelle (nombre décimal possible, ex. -0.5) :
  -2 = traitement très marqué extrême gauche, -1 = penche à gauche, 0 = équilibré / centre, +1 = penche à droite, +2 = très marqué extrême droite.
Un contenu factuel qui donne la parole de façon équilibrée à plusieurs camps vaut 0. Ne mets pas 0 par prudence : base-toi sur le texte.
N'emploie jamais de qualificatif péjoratif sur un camp politique.

Réponds UNIQUEMENT par un objet JSON :
{"score": nombre entre -2 et 2,
 "explication": "2 phrases maximum, factuelles, qui citent ce qui justifie la note",
 "pistes": "1 à 2 phrases concrètes pour rééquilibrer (quelle voix ou quel argument ajouter)",
 "parties_citees": ["noms EXACTS pris dans la liste fournie, pour les partis ou personnalités cités dans le contenu"],
 "confiance": "faible" | "moyenne" | "haute"}`;

const MAX_CARACTERES = 6000;

type Texte = { titre: string; corps: string; mots: number; acteursTags: { id: string; nom: string; campNom: string | null }[] };

/** Le camp d'un parti donne une note de départ quand il n'y a pas d'IA. */
const NOTE_PAR_CAMP: Record<string, number> = {
  "extreme gauche": -2, "gauche": -1, "ecologistes": -1, "centre": 0, "droite": 1, "extreme droite": 2,
};

async function rassemblerTexte(id: string): Promise<Texte | null> {
  const db = createAdminClient();
  const { data: s } = await db.from("sujets").select("id, titre, angle").eq("id", id).maybeSingle();
  if (!s) return null;
  const [{ data: sc }, { data: sources }, { data: tags }] = await Promise.all([
    db.from("scripts").select("ils_lont_dit, on_texplique, cest_dit").eq("sujet_id", id).maybeSingle(),
    db.from("sources_contenu").select("titre, citation, auteur_citation, fonction_auteur").eq("sujet_id", id),
    db.from("contenu_acteurs").select("acteur:acteurs_politiques(id, nom, camp:camps(nom))").eq("sujet_id", id),
  ]);
  const parts: string[] = [];
  if (s.angle) parts.push(`ANGLE : ${s.angle}`);
  if (sc?.ils_lont_dit) parts.push(`ILS L'ONT DIT :\n${sc.ils_lont_dit}`);
  if (sc?.on_texplique) parts.push(`ON T'EXPLIQUE :\n${sc.on_texplique}`);
  if (sc?.cest_dit) parts.push(`C'EST DIT. :\n${sc.cest_dit}`);
  const citations = (sources ?? []).filter((x) => x.citation).map((x) => `« ${x.citation} » — ${x.auteur_citation}, ${x.fonction_auteur}`);
  if (citations.length) parts.push(`CITATIONS :\n${citations.join("\n")}`);
  const sourcesTitres = (sources ?? []).map((x) => x.titre).filter(Boolean);
  if (sourcesTitres.length) parts.push(`SOURCES : ${sourcesTitres.join(" ; ")}`);
  const corps = parts.join("\n\n").slice(0, MAX_CARACTERES);
  const acteursTags = ((tags ?? []) as unknown as { acteur: { id: string; nom: string; camp: { nom: string } | null } | null }[])
    .filter((t) => t.acteur).map((t) => ({ id: t.acteur!.id, nom: t.acteur!.nom, campNom: t.acteur!.camp?.nom ?? null }));
  return { titre: s.titre, corps, mots: corps.split(/\s+/).filter(Boolean).length, acteursTags };
}

const empreinte = (t: Texte) => createHash("sha256").update(`${t.titre}\n${t.corps}\n${t.acteursTags.map((a) => a.id).sort().join(",")}`).digest("hex").slice(0, 32);

export type ResultatAnalyse =
  | { etat: "fait"; methode: "ia" | "regles" }
  | { etat: "inchange" }
  | { etat: "trop_court" }
  | { etat: "erreur"; message: string };

/** Analyse un sujet (ou le met à jour si son texte a changé). Sans clé IA : analyse simple d'après les partis cités. */
export async function analyserSujet(id: string): Promise<ResultatAnalyse> {
  const t = await rassemblerTexte(id);
  if (!t) return { etat: "erreur", message: "Sujet introuvable." };
  const hash = empreinte(t);
  const db = createAdminClient();
  const { data: ancienne } = await db.from("analyses_pluralisme").select("empreinte, methode").eq("sujet_id", id).maybeSingle();
  const utiliseIA = iaConfiguree();
  if (ancienne?.empreinte === hash && (ancienne.methode === "ia" || !utiliseIA)) return { etat: "inchange" };

  // ----- avec l'IA -----
  if (utiliseIA && t.mots >= 25) {
    const { data: acteurs } = await db.from("acteurs_politiques").select("id, nom");
    const connus = acteurs ?? [];
    try {
      const { json, modele } = await demanderJSON(
        SYSTEME,
        `TITRE : ${t.titre}\n\n${t.corps}\n\nPARTIS ET PERSONNALITÉS CONNUS (cite uniquement ceux-là, avec ce nom exact) :\n${connus.map((a) => `- ${a.nom}`).join("\n")}`,
      );
      const r = json as Record<string, unknown>;
      const score = Number(r.score);
      if (!Number.isFinite(score)) throw new ErreurIA("La note de l'IA est illisible.", "reponse");
      const cites = (Array.isArray(r.parties_citees) ? r.parties_citees : []).map(String);
      const nomsConnus = new Map(connus.map((a) => [normaliser(a.nom), a]));
      const reconnus = cites.map((n) => nomsConnus.get(normaliser(n))).filter((a): a is { id: string; nom: string } => Boolean(a));

      await db.from("analyses_pluralisme").upsert({
        sujet_id: id, score: Math.max(-2, Math.min(2, Math.round(score * 10) / 10)),
        explication: String(r.explication ?? "").slice(0, 600) || "Pas d'explication fournie.",
        pistes: String(r.pistes ?? "").slice(0, 400) || null,
        parties_citees: reconnus.map((a) => a.nom), confiance: ["faible", "moyenne", "haute"].includes(String(r.confiance)) ? String(r.confiance) : null,
        methode: "ia", modele, empreinte: hash, analyse_le: new Date().toISOString(),
      }, { onConflict: "sujet_id" });

      // Tags « citations » posés automatiquement (sans toucher à ceux saisis à la main).
      await db.from("contenu_acteurs").delete().eq("sujet_id", id).eq("origine", "ia");
      const dejaManuels = new Set(t.acteursTags.map((a) => a.id));
      const aAjouter = reconnus.filter((a) => !dejaManuels.has(a.id));
      if (aAjouter.length) await db.from("contenu_acteurs").upsert(aAjouter.map((a) => ({ sujet_id: id, acteur_id: a.id, origine: "ia" })), { onConflict: "sujet_id,acteur_id", ignoreDuplicates: true });
      return { etat: "fait", methode: "ia" };
    } catch (e) {
      const message = e instanceof ErreurIA ? e.message : "L'analyse IA a échoué.";
      // Limite gratuite ou panne : on ne bloque pas, on retombera sur l'analyse simple ci-dessous.
      if (!(e instanceof ErreurIA) || e.code === "cle" || e.code === "modele") return { etat: "erreur", message };
      if (e.code === "limite") return { etat: "erreur", message };
    }
  }

  // ----- sans IA : d'après les camps des partis cités -----
  const notes = t.acteursTags.map((a) => (a.campNom ? NOTE_PAR_CAMP[normaliser(a.campNom)] : undefined)).filter((n): n is number => n !== undefined);
  if (notes.length === 0) return { etat: "trop_court" };
  const moyenne = notes.reduce((x, y) => x + y, 0) / notes.length;
  await db.from("analyses_pluralisme").upsert({
    sujet_id: id, score: Math.round(moyenne * 10) / 10,
    explication: `Analyse simple, d'après les partis cités : ${t.acteursTags.map((a) => a.nom).join(", ")}.`,
    pistes: null, parties_citees: t.acteursTags.map((a) => a.nom), confiance: "faible",
    methode: "regles", modele: null, empreinte: hash, analyse_le: new Date().toISOString(),
  }, { onConflict: "sujet_id" });
  return { etat: "fait", methode: "regles" };
}

/** Analyse les sujets traités qui n'ont pas encore de note, ou dont le texte a changé. */
export async function analyserEnAttente(limite = 6): Promise<{ analyses: number; erreurs: string[] }> {
  const db = createAdminClient();
  const { data: sujets } = await db.from("sujets").select("id, modifie_le").neq("statut", "idee").order("modifie_le", { ascending: false }).limit(60);
  const ids = (sujets ?? []).map((s) => s.id as string);
  if (ids.length === 0) return { analyses: 0, erreurs: [] };
  const [{ data: notes }, { data: scripts }] = await Promise.all([
    db.from("analyses_pluralisme").select("sujet_id, analyse_le, methode").in("sujet_id", ids),
    db.from("scripts").select("sujet_id, modifie_le").in("sujet_id", ids),
  ]);
  const noteDe = new Map((notes ?? []).map((n) => [n.sujet_id as string, n]));
  const scriptDe = new Map((scripts ?? []).map((s) => [s.sujet_id as string, s.modifie_le as string]));
  const utiliseIA = iaConfiguree();

  const aFaire = (sujets ?? []).filter((s) => {
    const n = noteDe.get(s.id as string);
    if (!n) return true;
    if (utiliseIA && n.methode === "regles") return true;           // on remplace une analyse simple par celle de l'IA
    const plusRecent = Math.max(new Date(s.modifie_le as string).getTime(), new Date(scriptDe.get(s.id as string) ?? 0).getTime());
    return plusRecent > new Date(n.analyse_le as string).getTime();
  }).slice(0, limite);

  let analyses = 0;
  const erreurs: string[] = [];
  for (const s of aFaire) {
    const r = await analyserSujet(s.id as string);
    if (r.etat === "fait") analyses++;
    if (r.etat === "erreur") { erreurs.push(r.message); if (/Limite|clé|Modèle/.test(r.message)) break; }
  }
  return { analyses, erreurs: [...new Set(erreurs)] };
}
