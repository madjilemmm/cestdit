import type { SupabaseClient } from "@supabase/supabase-js";

/** Réglages du site (table `parametres`). Les valeurs par défaut vivent ici : la base ne les impose pas. */
export const PARAMETRES = [
  { groupe: "Flux d'actualité", cle: "flux_points_chaud", nom: "Points « sujet chaud »", aide: "Points ajoutés pour chaque média en plus qui parle du même sujet.", defaut: 15 },
  { groupe: "Flux d'actualité", cle: "flux_seuil_chaud", nom: "Médias pour un « sujet chaud »", aide: "À partir de combien de médias on affiche « Sujet chaud ».", defaut: 2 },
  { groupe: "Flux d'actualité", cle: "flux_fraicheur_max", nom: "Bonus de fraîcheur", aide: "Points d'une dépêche toute fraîche. Il baisse avec le temps.", defaut: 20 },
  { groupe: "Flux d'actualité", cle: "flux_fraicheur_heures", nom: "Durée du bonus (heures)", aide: "Au bout de ce temps, le bonus de fraîcheur tombe à zéro.", defaut: 48 },
  { groupe: "Flux d'actualité", cle: "flux_titre_en_plus", nom: "Poids du titre", aide: "Un mot-clé dans le titre compte ce nombre de fois plus que dans le résumé.", defaut: 2 },
  { groupe: "Flux d'actualité", cle: "flux_fenetre_jours", nom: "Âge maximum (jours)", aide: "On ignore les dépêches plus vieilles que ça.", defaut: 7 },
  { groupe: "Flux d'actualité", cle: "flux_purge_jours", nom: "Purge (jours)", aide: "Les dépêches non traitées plus vieilles que ça sont supprimées.", defaut: 30 },
  { groupe: "Baromètre de pluralisme", cle: "pluralisme_ecart", nom: "Écart toléré au centre", aide: "De -2 (extrême gauche) à +2 (extrême droite). En dessous de cet écart, on dit « bien centré ».", defaut: 0.5 },
  { groupe: "Baromètre de pluralisme", cle: "pluralisme_jours", nom: "Période analysée (jours)", aide: "Le baromètre regarde les contenus publiés sur cette durée.", defaut: 30 },
  { groupe: "Baromètre de pluralisme", cle: "pluralisme_seuil_haut", nom: "Seuil de sur-représentation (%)", aide: "Alerte si un camp dépasse cette part des citations.", defaut: 40 },
  { groupe: "Baromètre de pluralisme", cle: "pluralisme_seuil_bas", nom: "Seuil de sous-représentation (%)", aide: "Alerte si un camp (hors « Autres ») est sous cette part.", defaut: 5 },
  { groupe: "Baromètre de pluralisme", cle: "pluralisme_min_mentions", nom: "Citations minimum pour alerter", aide: "En dessous, on n'alerte pas : l'échantillon est trop petit.", defaut: 10 },
  { groupe: "Calendrier éditorial", cle: "calendrier_max_meme_concept", nom: "Même concept d'affilée (max)", aide: "Alerte si plus de ce nombre de couvertures du même concept se suivent.", defaut: 2 },
] as const;

export type CleParametre = (typeof PARAMETRES)[number]["cle"];

export async function lireParametres(supabase: SupabaseClient): Promise<Record<CleParametre, number>> {
  const { data } = await supabase.from("parametres").select("cle, valeur");
  const resultat = {} as Record<CleParametre, number>;
  for (const p of PARAMETRES) {
    const n = Number(data?.find((l) => l.cle === p.cle)?.valeur);
    resultat[p.cle] = Number.isFinite(n) ? n : p.defaut;
  }
  return resultat;
}
