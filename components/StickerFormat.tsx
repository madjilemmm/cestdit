import Image from "next/image";
import { formatPar } from "@/lib/constantes";

/**
 * Sticker officiel d'un format « -dit » (le SVG, jamais un badge recréé).
 * Incliné en alternant -2° et 2° selon `rang`. Un seul par élément.
 * À poser sur un fond blanc ou papier (jamais sur un fond de sa propre couleur :
 * le sticker « c'est toi qui l'dis. » est papier, donc on le pose sur du blanc).
 */
export function StickerFormat({ format, hauteur = 32, rang = 0 }: { format: string | null | undefined; hauteur?: number; rang?: number }) {
  const f = formatPar(format);
  if (!f) return null;
  const h = Math.max(hauteur, 24);
  return (
    <Image
      src={`/brand/${f.fichier}`}
      alt={f.nom}
      title={`${f.nom} — ${f.sens}`}
      width={Math.round(h * f.ratio)}
      height={h}
      unoptimized
      style={{ transform: `rotate(${rang % 2 === 0 ? -2 : 2}deg)` }}
      className="shrink-0"
    />
  );
}
