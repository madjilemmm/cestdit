import Link from "next/link";

/** Deux façons de voir les mêmes sujets : en liste, ou en colonnes (le pipeline). */
export function OngletsSujets({ actif }: { actif: "liste" | "colonnes" }) {
  return (
    <nav aria-label="Façon d'afficher les sujets" className="onglets mb-6">
      <Link href="/sujets" className="onglet" aria-current={actif === "liste" ? "page" : undefined}>En liste</Link>
      <Link href="/pipeline" className="onglet" aria-current={actif === "colonnes" ? "page" : undefined}>En colonnes (étapes)</Link>
    </nav>
  );
}
