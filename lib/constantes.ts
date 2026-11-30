/** Listes de la charte : formats « -dit », concepts, étapes du pipeline, plateformes. */

export type FormatId =
  | "cestdit" | "contredit" | "non_dit" | "oui_dit" | "interdit" | "predit" | "cest_toi_qui_ldis" | "monde_dit";

export const FORMATS: {
  id: FormatId; nom: string; sens: string; fichier: string; ratio: number;
  /** Couleur du sticker : on ne le pose jamais sur un fond de cette couleur. */
  couleur: "bleu" | "rose" | "encre" | "menthe" | "orange" | "jaune" | "papier";
}[] = [
  { id: "cestdit", nom: "c'est dit.", sens: "Le décryptage", fichier: "format-cestdit.svg", ratio: 664.4 / 213.3, couleur: "bleu" },
  { id: "contredit", nom: "contredit.", sens: "Le débat, deux avis", fichier: "format-contredit.svg", ratio: 749.1 / 213.3, couleur: "rose" },
  { id: "non_dit", nom: "non-dit.", sens: "Les coulisses", fichier: "format-non-dit.svg", ratio: 643.7 / 213.2, couleur: "encre" },
  { id: "oui_dit", nom: "ouï-dit.", sens: "Le vrai ou faux", fichier: "format-oui-dit.svg", ratio: 612.0 / 213.2, couleur: "menthe" },
  { id: "interdit", nom: "interdit.", sens: "Ce que la loi permet ou non", fichier: "format-interdit.svg", ratio: 659.0 / 213.3, couleur: "orange" },
  { id: "predit", nom: "prédit.", sens: "Le suivi des promesses", fichier: "format-predit.svg", ratio: 573.6 / 226.8, couleur: "jaune" },
  { id: "cest_toi_qui_ldis", nom: "c'est toi qui l'dis.", sens: "Le micro tendu aux 16-30 ans", fichier: "format-cest-toi-qui-ldis.svg", ratio: 1109.2 / 226.8, couleur: "papier" },
  // Ajouté par l'équipe : l'actu internationale. Sticker créé dans le même gabarit (papier, contour bleu-direct).
  { id: "monde_dit", nom: "monde-dit.", sens: "L'actu internationale", fichier: "format-monde-dit.svg", ratio: 3.781, couleur: "papier" },
];

export const IDS_FORMATS: string[] = FORMATS.map((f) => f.id);

export const formatPar = (id: string | null | undefined) => FORMATS.find((f) => f.id === id) ?? null;

export const CONCEPTS = [
  { id: "A", nom: "La Tribune", sens: "Qui parle" },
  { id: "B", nom: "Le Point", sens: "On compte" },
  { id: "C", nom: "Le Compte rendu", sens: "On décode" },
] as const;
export type ConceptId = "A" | "B" | "C";

export const ETAPES = [
  { id: "idee", nom: "Idée" },
  { id: "recherche", nom: "Recherche" },
  { id: "script", nom: "Script" },
  { id: "visuel_montage", nom: "Visuel / Montage" },
  { id: "relecture", nom: "Relecture" },
  { id: "valide", nom: "Validé" },
  { id: "publie", nom: "Publié" },
] as const;
export type EtapeId = (typeof ETAPES)[number]["id"];
export const etapePar = (id: string) => ETAPES.find((e) => e.id === id);

export const PLATEFORMES = [
  { id: "instagram", nom: "Instagram" },
  { id: "tiktok", nom: "TikTok" },
  { id: "youtube", nom: "YouTube" },
] as const;
export const plateformePar = (id: string | null | undefined) => PLATEFORMES.find((p) => p.id === id);

export const PRIORITES = [
  { id: "basse", nom: "Basse" },
  { id: "normale", nom: "Normale" },
  { id: "haute", nom: "Haute" },
] as const;

/**
 * Couleurs des graphiques : on les fait TOURNER (jamais une couleur par parti ou camp).
 * Pensées pour des blocs `encre` (jamais l'encre elle-même) ; bleu, papier et orange ne sont jamais voisins.
 * Le décalage change chaque semaine.
 */
export const COULEURS_GRAPHIQUE = [
  "var(--rose-bulle)", "var(--orange-tampon)", "var(--jaune-signal)",
  "var(--bleu-direct)", "var(--vert-menthe)", "var(--papier)",
];

export function numeroSemaine(d = new Date()): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const jour = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - jour);
  const debut = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - debut.getTime()) / 86_400_000 + 1) / 7);
}

/** Couleur d'un élément d'un graphique : selon son rang d'affichage + la semaine. */
export function couleurGraphique(rang: number): string {
  return COULEURS_GRAPHIQUE[(rang + numeroSemaine()) % COULEURS_GRAPHIQUE.length];
}

/** Toutes les dates s'affichent à l'heure de Paris, quel que soit le serveur. */
export const FUSEAU = "Europe/Paris";

export const formaterDate = (iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions) =>
  iso ? new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, ...(opts ?? { day: "numeric", month: "short", year: "numeric" }) }).format(new Date(iso)) : "—";

export const formaterDateHeure = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** « 2026-12-01T10:00 » saisi à l'heure de Paris -> instant UTC (ISO). */
export function parisVersIso(local: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(local);
  if (!m) return null;
  const naif = new Date(`${m[1]}T${m[2]}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: FUSEAU, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(naif).map((p) => [p.type, p.value]),
  );
  const enParis = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(naif.getTime() - (enParis - naif.getTime())).toISOString();
}

/** Instant ISO -> « YYYY-MM-DD » à l'heure de Paris. */
export const jourParis = (iso: string | Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
