"use client";

import { useActionState } from "react";
import { Scale } from "lucide-react";
import type { Etat } from "@/lib/types-actions";
import { comparerDossier } from "./actions";

/** « Comparer avec l'IA » : ce que les médias ont en commun, ce qui change, ce qu'il faut vérifier. */
export function ComparaisonIA({ ids }: { ids: string }) {
  const [etat, action, enCours] = useActionState<Etat, FormData>(comparerDossier, null);
  return (
    <div className="flex flex-col gap-3">
      <form action={action}>
        <input type="hidden" name="ids" value={ids} />
        <button type="submit" className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]" disabled={enCours}>
          <Scale size={16} strokeWidth={2.4} aria-hidden />{enCours ? "L'IA compare…" : "Comparer avec l'IA"}
        </button>
      </form>
      {etat?.erreur ? <p className="bg-rose-bulle rounded-champ secondaire px-3 py-2" role="alert">{etat.erreur}</p> : null}
      {etat?.ok ? <div className="bg-papier rounded-carte corps whitespace-pre-line p-4" aria-live="polite">{etat.ok}</div> : null}
    </div>
  );
}
