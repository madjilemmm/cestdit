import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  calculerScore, lireReglages, memeSujet, preparerMotsCles, quasiIdentiques,
  type FormatDit, type MotCle,
} from "./score";
import { jetons } from "./texte";
import { MAX_PAR_FLUX, parser, telecharger, versCandidat, type Candidat, type ItemBrut, type Source } from "./lecture";

export type ResultatSource = { nom: string; ok: boolean; lues: number; nouvelles: number; erreur?: string };
export type ResultatFlux = { nouvelles: number; sources: ResultatSource[]; purgees: number; duree_ms: number };

/**
 * Cœur du flux : lit les sources actives, ignore les doublons, calcule les scores,
 * repère les « sujets chauds », purge l'ancien. Appelé par la route protégée
 * (GitHub Actions) et par le bouton « Actualiser ».
 */
export async function rafraichirFlux(): Promise<ResultatFlux> {
  const debut = Date.now();
  const db = createAdminClient();

  const [{ data: sources }, { data: motsBruts }, { data: params }] = await Promise.all([
    db.from("sources_flux").select("id, nom, url_flux").eq("actif", true),
    db.from("mots_cles").select("mot, categorie, poids, format, actif"),
    db.from("parametres").select("cle, valeur"),
  ]);

  const reglages = lireReglages(params ?? []);
  const mots = preparerMotsCles((motsBruts ?? []) as MotCle[]);
  const num = (cle: string, d: number) => {
    const x = Number(params?.find((p) => p.cle === cle)?.valeur);
    return Number.isFinite(x) && x > 0 ? x : d;
  };
  const fenetreJours = num("flux_fenetre_jours", 7);
  const purgeJours = num("flux_purge_jours", 30);
  const limite = new Date(Date.now() - fenetreJours * 86_400_000);

  // 1. Lecture de toutes les sources en parallèle : une panne n'arrête pas les autres.
  const lectures = await Promise.all(
    ((sources ?? []) as Source[]).map(async (src) => {
      try {
        const flux = await parser.parseString(await telecharger(src.url_flux));
        const candidats = (flux.items as ItemBrut[])
          .slice(0, MAX_PAR_FLUX)
          .map((it) => versCandidat(src, it, limite))
          .filter((c): c is Candidat => c !== null);
        return { src, candidats, erreur: null as string | null };
      } catch (e) {
        return { src, candidats: [] as Candidat[], erreur: e instanceof Error ? e.message : "Erreur inconnue" };
      }
    }),
  );

  // 2. Doublons : même lien (garanti par la base) ou titre quasi identique chez la même source.
  const { data: recentes } = await db
    .from("depeches").select("source_id, titre").gte("created_at", limite.toISOString()).limit(5000);
  const dejaVus = new Map<string, Set<string>[]>();
  for (const r of recentes ?? []) {
    if (!r.source_id) continue;
    (dejaVus.get(r.source_id) ?? dejaVus.set(r.source_id, []).get(r.source_id)!).push(jetons(r.titre));
  }

  const resultats: ResultatSource[] = [];
  let totalNouvelles = 0;

  for (const { src, candidats, erreur } of lectures) {
    if (erreur) {
      resultats.push({ nom: src.nom, ok: false, lues: 0, nouvelles: 0, erreur });
      await db.from("sources_flux").update({ derniere_erreur: erreur }).eq("id", src.id);
      continue;
    }
    const vus = dejaVus.get(src.id) ?? [];
    const aInserer: (Candidat & { score: number; detail_score: unknown; format_suggere: FormatDit | null })[] = [];
    for (const c of candidats) {
      const j = jetons(c.titre);
      if (vus.some((v) => quasiIdentiques(v, j))) continue;
      vus.push(j);
      const { score, detail, format } = calculerScore({
        titre: c.titre, resume: c.resume, publieeLe: c.publiee_le ? new Date(c.publiee_le) : null,
        nbSources: 1, mots, reglages,
      });
      aInserer.push({ ...c, score, detail_score: detail, format_suggere: format });
    }
    dejaVus.set(src.id, vus);

    let nouvelles = 0;
    if (aInserer.length > 0) {
      const { data: ajoutees, error } = await db
        .from("depeches")
        .upsert(aInserer, { onConflict: "lien", ignoreDuplicates: true })
        .select("id");
      if (error) {
        resultats.push({ nom: src.nom, ok: false, lues: candidats.length, nouvelles: 0, erreur: error.message });
        await db.from("sources_flux").update({ derniere_erreur: error.message }).eq("id", src.id);
        continue;
      }
      nouvelles = ajoutees?.length ?? 0;
    }
    totalNouvelles += nouvelles;
    resultats.push({ nom: src.nom, ok: true, lues: candidats.length, nouvelles });
    await db.from("sources_flux")
      .update({ derniere_maj: new Date().toISOString(), derniere_erreur: null }).eq("id", src.id);
  }

  // 3. « Sujets chauds » + fraîcheur : on recalcule les scores des dépêches récentes.
  await recalculerScores(fenetreJours);

  // 4. Purge des dépêches non traitées trop anciennes.
  const { data: purgees } = await db.rpc("purger_depeches", { jours: purgeJours });

  return {
    nouvelles: totalNouvelles, sources: resultats,
    purgees: typeof purgees === "number" ? purgees : 0, duree_ms: Date.now() - debut,
  };
}

async function recalculerScores(fenetreJours: number) {
  const db = createAdminClient();
  const [{ data: motsBruts }, { data: params }] = await Promise.all([
    db.from("mots_cles").select("mot, categorie, poids, format, actif"),
    db.from("parametres").select("cle, valeur"),
  ]);
  const reglages = lireReglages(params ?? []);
  const mots = preparerMotsCles((motsBruts ?? []) as MotCle[]);

  const depuis = new Date(Date.now() - fenetreJours * 86_400_000).toISOString();
  const { data } = await db
    .from("depeches")
    .select("id, source_id, titre, titre_normalise, lien, resume, publiee_le, score, nb_sources, format_suggere, format_manuel")
    .in("statut", ["nouvelle", "veille"])
    .gte("created_at", depuis)
    .order("created_at", { ascending: false })
    .limit(1500);
  const lignes = data ?? [];
  const toks = lignes.map((l) => jetons(l.titre));

  const maj: Record<string, unknown>[] = [];
  lignes.forEach((l, i) => {
    // Nombre de sources différentes qui parlent du même sujet (la nôtre comprise).
    const sourcesDuSujet = new Set<string>([l.source_id ?? l.id]);
    lignes.forEach((m, j) => {
      if (i !== j && m.source_id && m.source_id !== l.source_id && memeSujet(toks[i], toks[j])) {
        sourcesDuSujet.add(m.source_id);
      }
    });
    const { score, detail, format } = calculerScore({
      titre: l.titre, resume: l.resume, publieeLe: l.publiee_le ? new Date(l.publiee_le) : null,
      nbSources: sourcesDuSujet.size, mots, reglages,
    });
    const formatFinal = l.format_manuel ? l.format_suggere : format;
    if (Math.abs(score - Number(l.score)) < 0.1 && sourcesDuSujet.size === l.nb_sources && formatFinal === l.format_suggere) return;
    maj.push({
      id: l.id, titre: l.titre, titre_normalise: l.titre_normalise, lien: l.lien,
      score, detail_score: detail, nb_sources: sourcesDuSujet.size, format_suggere: formatFinal,
    });
  });

  for (let i = 0; i < maj.length; i += 200) {
    await db.from("depeches").upsert(maj.slice(i, i + 200), { onConflict: "id" });
  }
}
