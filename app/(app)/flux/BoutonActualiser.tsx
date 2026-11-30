"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { Tampon } from "@/components/Tampon";
import { actualiser } from "./actions";
import type { Etat } from "@/lib/types-actions";

export function BoutonActualiser() {
  const [etat, action, enCours] = useActionState<Etat, FormData>(actualiser, null);
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-3">
      <button type="submit" className="btn-primaire" disabled={enCours}>
        <RefreshCw size={18} strokeWidth={2.4} aria-hidden className={enCours ? "animate-spin" : ""} />
        {enCours ? "Un instant…" : "Actualiser"}
      </button>
      {enCours ? <span className="didascalie">(Murmures.)</span> : null}
      {etat?.ok ? <><Tampon>Inscrit au compte rendu</Tampon><span className="corps-fort">{etat.ok}</span></> : null}
      {etat?.erreur ? <span className="bg-rose-bulle rounded-carte corps-fort px-4 py-2">(Brouhaha.) {etat.erreur}</span> : null}
    </form>
  );
}
