"use client";

import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import type { Etat } from "@/lib/types-actions";
import { analyserMaintenant } from "./actions";

export function BoutonAnalyser() {
  const [etat, action, enCours] = useActionState<Etat, FormData>(analyserMaintenant, null);
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-3">
      <button type="submit" className="btn-primaire" disabled={enCours}>
        <Sparkles size={18} strokeWidth={2.4} aria-hidden className={enCours ? "animate-pulse" : ""} />
        {enCours ? "Analyse en cours…" : "Analyser maintenant"}
      </button>
      {etat?.ok ? <span className="corps-fort">{etat.ok}</span> : null}
      {etat?.erreur ? <span className="bg-rose-bulle rounded-champ secondaire max-w-72 px-3 py-1.5">{etat.erreur}</span> : null}
    </form>
  );
}
