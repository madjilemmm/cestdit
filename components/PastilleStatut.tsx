import { etapePar } from "@/lib/constantes";

/** Pastille de statut du pipeline, aux couleurs de la charte. */
const STYLES: Record<string, string> = {
  idee: "",
  recherche: "pastille-rose",
  script: "pastille-jaune",
  visuel_montage: "pastille-rose",
  relecture: "pastille-jaune",
  valide: "pastille-encre",
  publie: "pastille-menthe",
};

export function PastilleStatut({ statut, bloque = false }: { statut: string; bloque?: boolean }) {
  if (bloque) {
    return <span className="pastille pastille-orange">Bloqué</span>;
  }
  return <span className={`pastille ${STYLES[statut] ?? ""}`}>{etapePar(statut)?.nom ?? statut}</span>;
}
