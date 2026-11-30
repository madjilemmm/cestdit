import { enCommun, jaccard, jetons, normaliser } from "./texte";

export type FormatDit =
  | "cestdit" | "contredit" | "non_dit" | "oui_dit" | "interdit" | "predit" | "cest_toi_qui_ldis" | "monde_dit";

export type MotCle = {
  mot: string;
  categorie: "jeunes" | "institutionnel" | "format";
  poids: number;
  format: FormatDit | null;
  actif: boolean;
};

export type Reglages = {
  pointsChaud: number;     // points par source supplémentaire
  fraicheurMax: number;    // bonus d'une dépêche toute fraîche
  fraicheurHeures: number; // durée au bout de laquelle le bonus est nul
  titreEnPlus: number;     // un mot du titre compte N fois plus qu'un mot du résumé
  seuilChaud: number;      // nb de sources pour « sujet chaud »
};

export const REGLAGES_PAR_DEFAUT: Reglages = {
  pointsChaud: 15, fraicheurMax: 20, fraicheurHeures: 48, titreEnPlus: 2, seuilChaud: 2,
};

/** Lit les réglages de la table `parametres` (valeurs jsonb) avec des valeurs de secours. */
export function lireReglages(lignes: { cle: string; valeur: unknown }[]): Reglages {
  const v = (cle: string, defaut: number) => {
    const x = Number(lignes.find((l) => l.cle === cle)?.valeur);
    return Number.isFinite(x) ? x : defaut;
  };
  const d = REGLAGES_PAR_DEFAUT;
  return {
    pointsChaud: v("flux_points_chaud", d.pointsChaud),
    fraicheurMax: v("flux_fraicheur_max", d.fraicheurMax),
    fraicheurHeures: Math.max(1, v("flux_fraicheur_heures", d.fraicheurHeures)),
    titreEnPlus: v("flux_titre_en_plus", d.titreEnPlus),
    seuilChaud: v("flux_seuil_chaud", d.seuilChaud),
  };
}

/** Mot-clé préparé : on le compare sur du texte normalisé, un « s »/« x » final toléré. */
type MotPrepare = MotCle & { motif: RegExp };

export function preparerMotsCles(mots: MotCle[]): MotPrepare[] {
  return mots
    .filter((m) => m.actif && normaliser(m.mot))
    .map((m) => {
      const n = normaliser(m.mot).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return { ...m, motif: new RegExp(`(^| )${n}(s|x)?( |$)`) };
    });
}

export type DetailScore = {
  jeunes: string[];
  institutionnel: string[];
  chaud: number;      // nombre de sources qui parlent du même sujet
  fraicheur: number;  // points de fraîcheur
  total: number;
};

export function calculerScore(args: {
  titre: string;
  resume: string | null;
  publieeLe: Date | null;
  nbSources: number;
  mots: MotPrepare[];
  reglages: Reglages;
  maintenant?: Date;
}): { score: number; detail: DetailScore; format: FormatDit | null } {
  const { titre, resume, publieeLe, nbSources, mots, reglages } = args;
  const maintenant = args.maintenant ?? new Date();
  const nTitre = normaliser(titre);
  const nResume = normaliser(resume ?? "");

  const trouves: Record<"jeunes" | "institutionnel", string[]> = { jeunes: [], institutionnel: [] };
  const pointsFormat = new Map<FormatDit, number>();
  let points = 0;

  for (const m of mots) {
    const dansTitre = m.motif.test(nTitre);
    const dansResume = !dansTitre && m.motif.test(nResume);
    if (!dansTitre && !dansResume) continue;
    const poids = m.poids * (dansTitre ? reglages.titreEnPlus : 1);
    if (m.categorie === "format") {
      if (m.format) pointsFormat.set(m.format, (pointsFormat.get(m.format) ?? 0) + poids);
    } else {
      trouves[m.categorie].push(m.mot);
      points += poids;
    }
  }

  const chaud = Math.max(0, nbSources - 1) * reglages.pointsChaud;

  let fraicheur = 0;
  if (publieeLe) {
    const heures = (maintenant.getTime() - publieeLe.getTime()) / 3_600_000;
    fraicheur = Math.max(0, reglages.fraicheurMax * (1 - Math.max(0, heures) / reglages.fraicheurHeures));
  }

  let format: FormatDit | null = null;
  let meilleur = 0;
  for (const [f, p] of pointsFormat) if (p > meilleur) { meilleur = p; format = f; }

  const total = Math.round((points + chaud + fraicheur) * 10) / 10;
  return {
    score: total,
    format,
    detail: { ...trouves, chaud: nbSources, fraicheur: Math.round(fraicheur * 10) / 10, total },
  };
}

/**
 * « Même info reprise par plusieurs sources » : deux titres de sources différentes
 * qui partagent assez de mots importants parlent probablement du même sujet.
 * C'est une règle simple (pas d'IA) : elle peut se tromper, d'où le réglage du seuil.
 */
export function memeSujet(a: Set<string>, b: Set<string>): boolean {
  return enCommun(a, b) >= 3 && jaccard(a, b) >= 0.35;
}

/** Titres quasi identiques chez la même source = doublon à ignorer. */
export function quasiIdentiques(a: Set<string>, b: Set<string>): boolean {
  return jaccard(a, b) >= 0.85;
}

export { jetons };
