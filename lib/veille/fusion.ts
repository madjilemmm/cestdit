import { enCommun, jaccard, jetons } from "../flux/texte";
import { preparerMotsCles, type MotCle } from "../flux/score";
import { normaliser } from "../flux/texte";

export type Tendance = {
  id: string;
  plateforme: string;
  libelle: string;
  url: string | null;
  detail: string | null;
  rang: number | null;
  volume: string | null;
  origine: "auto" | "manuel";
};

export type GroupeTendance = {
  libelle: string;
  tendances: Tendance[];
  plateformes: string[];
  /** Mots-clés de la rédaction trouvés (jeunes / institutionnel) : la tendance touche nos thèmes. */
  themes: string[];
  score: number;
  url: string | null;
  detail: string | null;
};

/** Les mots de la rédaction (jeunes, institutionnel) trouvés dans la tendance. Vide = hors sujet pour nous. */
export function themesDe(t: Pick<Tendance, "libelle" | "detail">, mots: MotCle[]): string[] {
  const prep = preparerMotsCles(mots.filter((m) => m.categorie !== "format"));
  const texte = normaliser(`${t.libelle.replace(/^#/, "")} ${t.detail ?? ""}`);
  return [...new Set(prep.filter((m) => m.motif.test(texte)).map((m) => m.mot))];
}

/** Rapproche les tendances qui parlent de la même chose sur plusieurs plateformes, et les classe. */
export function fusionner(liste: Tendance[], mots: MotCle[]): GroupeTendance[] {
  // Poids de chaque tendance : sa place dans sa plateforme (les saisies manuelles comptent pour 70).
  const parPlateforme = new Map<string, number>();
  for (const t of liste) parPlateforme.set(t.plateforme, Math.max(parPlateforme.get(t.plateforme) ?? 0, t.rang ?? 0));
  const poids = (t: Tendance) => (t.origine === "manuel" || !t.rang ? 70 : Math.round(100 * (1 - (t.rang - 1) / Math.max(1, parPlateforme.get(t.plateforme) ?? 1))));

  const jet = liste.map((t) => jetons(`${t.libelle.replace(/^#/, "")} ${t.detail ?? ""}`));
  const parent = liste.map((_, i) => i);
  const racine = (i: number): number => (parent[i] === i ? i : (parent[i] = racine(parent[i])));
  for (let i = 0; i < liste.length; i++) {
    for (let j = i + 1; j < liste.length; j++) {
      if (liste[i].plateforme === liste[j].plateforme) continue; // une même plateforme ne se fusionne pas avec elle-même
      if (enCommun(jet[i], jet[j]) >= 2 && jaccard(jet[i], jet[j]) >= 0.3) parent[racine(j)] = racine(i);
    }
  }
  const groupes = new Map<number, Tendance[]>();
  liste.forEach((t, i) => groupes.set(racine(i), [...(groupes.get(racine(i)) ?? []), t]));

  return [...groupes.values()].map((ts) => {
    const meilleur = [...ts].sort((a, b) => poids(b) - poids(a))[0];
    const plateformes = [...new Set(ts.map((t) => t.plateforme))];
    const themes = [...new Set(ts.flatMap((t) => themesDe(t, mots)))];
    const avecLien = ts.find((t) => t.url && t.detail) ?? ts.find((t) => t.url);
    return {
      libelle: meilleur.libelle,
      tendances: ts,
      plateformes,
      themes,
      score: poids(meilleur) + 25 * (plateformes.length - 1) + (themes.length ? 20 : 0),
      url: avecLien?.url ?? null,
      detail: ts.find((t) => t.detail)?.detail ?? null,
    };
  }).sort((a, b) => b.score - a.score);
}
