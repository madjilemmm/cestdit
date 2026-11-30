/**
 * Lecture du « cap » éditorial à partir des notes de chaque contenu.
 * Échelle : -2 extrême gauche · -1 gauche · 0 centre · +1 droite · +2 extrême droite.
 * (Fichier sans dépendance : utilisable côté serveur comme côté navigateur.)
 */

export const BANDES = [
  { id: "eg", nom: "Extrême gauche", court: "EG", min: -2, max: -1.5 },
  { id: "g", nom: "Gauche", court: "G", min: -1.5, max: -0.5 },
  { id: "c", nom: "Centre", court: "C", min: -0.5, max: 0.5 },
  { id: "d", nom: "Droite", court: "D", min: 0.5, max: 1.5 },
  { id: "ed", nom: "Extrême droite", court: "ED", min: 1.5, max: 2 },
] as const;
export type BandeId = (typeof BANDES)[number]["id"];

export function bandeDe(score: number): (typeof BANDES)[number] {
  if (score < -1.5) return BANDES[0];
  if (score < -0.5) return BANDES[1];
  if (score <= 0.5) return BANDES[2];
  if (score <= 1.5) return BANDES[3];
  return BANDES[4];
}

export type NoteContenu = { score: number; score_manuel: number | null };
export const noteRetenue = (n: NoteContenu) => (n.score_manuel ?? n.score);

export type Cap = {
  n: number;
  moyenne: number;
  bande: (typeof BANDES)[number];
  /** Combien de contenus par bande. */
  repartition: Record<BandeId, number>;
  /** « centre » si on est dans la zone d'équilibre, sinon le côté vers lequel on penche. */
  tendance: "centre" | "gauche" | "droite";
  phrase: string;
  conseil: string;
};

/** `ecart` : jusqu'où la moyenne peut s'éloigner de 0 avant qu'on dise « tu penches » (0,5 par défaut). */
export function calculerCap(notes: NoteContenu[], ecart = 0.5): Cap {
  const valeurs = notes.map(noteRetenue);
  const n = valeurs.length;
  const repartition: Record<BandeId, number> = { eg: 0, g: 0, c: 0, d: 0, ed: 0 };
  for (const v of valeurs) repartition[bandeDe(v).id]++;
  const moyenne = n ? valeurs.reduce((t, v) => t + v, 0) / n : 0;
  const bande = bandeDe(moyenne);
  const tendance = Math.abs(moyenne) <= ecart ? "centre" : moyenne < 0 ? "gauche" : "droite";

  let phrase: string;
  let conseil: string;
  if (n === 0) {
    phrase = "Pas encore assez de contenus pour dire où tu penches.";
    conseil = "Dès que des sujets passent en relecture, l'analyse se fait toute seule.";
  } else if (tendance === "centre") {
    phrase = "Tu es bien centré·e.";
    conseil = "Continue à varier les voix : l'équilibre se joue contenu après contenu.";
  } else {
    const fort = Math.abs(moyenne) > 1.5;
    const cote = tendance === "gauche" ? (fort ? "l'extrême gauche" : "la gauche") : (fort ? "l'extrême droite" : "la droite");
    const oppose = tendance === "gauche" ? "à droite" : "à gauche";
    phrase = `Ton fil penche vers ${cote}.`;
    conseil = `Pour recentrer : sur les prochains sujets, cherche des voix et des arguments ${oppose}, et cite-les avec la même place.`;
  }
  return { n, moyenne, bande, repartition, tendance, phrase, conseil };
}
