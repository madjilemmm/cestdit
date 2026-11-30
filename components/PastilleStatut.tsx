import { etapePar } from "@/lib/constantes";

/** Pastille de statut du pipeline, aux couleurs de la charte. */
const STYLES: Record<string, string> = {
  idee: "bg-papier text-encre border-encre",
  recherche: "bg-rose-bulle text-encre border-rose-bulle",
  script: "bg-jaune-signal text-encre border-jaune-signal",
  visuel_montage: "bg-rose-bulle text-encre border-rose-bulle",
  relecture: "bg-jaune-signal text-encre border-jaune-signal",
  valide: "bg-encre text-papier border-encre",
  publie: "bg-vert-menthe text-encre border-vert-menthe",
};

export function PastilleStatut({ statut, bloque = false }: { statut: string; bloque?: boolean }) {
  if (bloque) {
    return <span className="pastille bg-orange-tampon text-encre border-orange-tampon">Bloqué</span>;
  }
  return <span className={`pastille ${STYLES[statut] ?? ""}`}>{etapePar(statut)?.nom ?? statut}</span>;
}
