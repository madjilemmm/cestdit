"use client";

import { useActionState, type ReactNode } from "react";
import type { Etat } from "@/lib/types-actions";

/** Bouton qui lance une action serveur et affiche son résultat à côté (message de réussite ou d'erreur). */
export function BoutonResultat({
  action, children, attente = "Un instant…", className = "btn-primaire",
}: {
  action: (prev: Etat, f: FormData) => Promise<Etat>;
  children: ReactNode; attente?: string; className?: string;
}) {
  const [etat, formAction, enCours] = useActionState<Etat, FormData>(action, null);
  return (
    <form action={formAction} className="flex flex-wrap items-center justify-end gap-3">
      <button type="submit" className={className} disabled={enCours}>
        {enCours ? attente : children}
      </button>
      {etat?.ok ? <span className="corps-fort" aria-live="polite">{etat.ok}</span> : null}
      {etat?.erreur ? <span className="bg-rose-bulle rounded-champ secondaire max-w-80 px-3 py-1.5" role="alert">{etat.erreur}</span> : null}
    </form>
  );
}
