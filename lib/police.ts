import localFont from "next/font/local";

/**
 * Polices hébergées dans le projet (dossier /fonts), pas téléchargées pendant le build :
 * plus de dépendance à Google Fonts au moment du déploiement. Mêmes polices, mêmes graisses.
 *   - Titan One : la voix de la marque
 *   - Inter : l'information (variable : toutes les graisses 100 à 900, dont 500, 600, 700, 800)
 */
export const titan = localFont({
  src: "../fonts/TitanOne-latin.woff2",
  weight: "400",
  style: "normal",
  variable: "--police-titan",
  display: "swap",
});

export const inter = localFont({
  src: [
    { path: "../fonts/Inter-latin-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/Inter-latin-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--police-inter",
  display: "swap",
});
