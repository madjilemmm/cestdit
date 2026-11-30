"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { BANDES } from "@/lib/ia/cap";
import type { Etat } from "@/lib/types-actions";
import { corrigerOrientation } from "./actions";

/** Menu pour corriger la note d'un contenu : il s'applique dès qu'on change la valeur. */
export function CorrectionNote({ id, valeur }: { id: string; valeur: number | null }) {
  const [etat, action] = useActionState<Etat, FormData>(corrigerOrientation, null);
  const options = [{ v: "auto", n: "Note automatique" }, ...BANDES.map((b, i) => ({ v: String([-2, -1, 0, 1, 2][i]), n: b.nom }))];
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`note-${id}`}>Corriger l&apos;orientation</label>
      <select id={`note-${id}`} name="note" defaultValue={valeur === null ? "auto" : String(valeur)} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="pastille cursor-pointer">
        {options.map((o) => <option key={o.v} value={o.v}>{o.n}</option>)}
      </select>
      {etat?.ok ? <Check size={16} strokeWidth={2.4} aria-label="Corrigé" /> : null}
    </form>
  );
}
