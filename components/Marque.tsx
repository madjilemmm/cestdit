import Image from "next/image";

/**
 * Logos officiels. On affiche UNIQUEMENT les SVG de /public/brand, tels quels :
 * jamais redessinés, jamais déformés (le ratio est celui du viewBox du fichier).
 */
const FICHIERS = {
  "principal-papier": { src: "/brand/cestdit-logo-papier.svg", ratio: 256 / 256 },
  "principal-encre": { src: "/brand/cestdit-logo-encre.svg", ratio: 256 / 256 },
  "horizontal-papier": { src: "/brand/cestdit-horizontal-papier.svg", ratio: 596.3 / 122.9 },
  "horizontal-encre": { src: "/brand/cestdit-horizontal-encre.svg", ratio: 596.3 / 122.9 },
  "icone-papier": { src: "/brand/cestdit-icone-papier.svg", ratio: 220 / 254 },
  "icone-encre": { src: "/brand/cestdit-icone-encre.svg", ratio: 220 / 254 },
  "icone-couleur": { src: "/brand/cestdit-icone-couleur.svg", ratio: 220 / 254 },
} as const;

/** Tailles minimales de la charte : principal 64 px, horizontal 24 px de haut, icône 16 px. */
const MINIMUM = { principal: 64, horizontal: 24, icone: 16 } as const;

export type Logo = keyof typeof FICHIERS;

export function Marque({
  logo,
  hauteur,
  className,
}: {
  logo: Logo;
  /** Hauteur affichée en px. */
  hauteur: number;
  className?: string;
}) {
  const { src, ratio } = FICHIERS[logo];
  const famille = logo.startsWith("principal") ? "principal" : logo.startsWith("horizontal") ? "horizontal" : "icone";
  const h = Math.max(hauteur, MINIMUM[famille]);
  return (
    <Image
      src={src}
      alt="C'est dit."
      width={Math.round(h * ratio)}
      height={h}
      unoptimized
      priority
      className={className}
    />
  );
}
