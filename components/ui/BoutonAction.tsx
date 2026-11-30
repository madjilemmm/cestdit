"use client";

import { useActionState } from "react";
import type { Etat } from "@/lib/types-actions";

/**
 * Petit bouton qui lance une action serveur sans quitter la page.
 * Montre l'erreur (rose) sous le bouton, et le « point final » qui tombe si l'action le demande.
 */
export function BoutonAction({
  action, champs, children, className = "btn-secondaire", titre, afficherOk = false,
}: {
  action: (prev: Etat, f: FormData) => Promise<Etat>;
  champs: Record<string, string>;
  children: React.ReactNode; className?: string; titre?: string; afficherOk?: boolean;
}) {
  const [etat, formAction, enCours] = useActionState<Etat, FormData>(action, null);
  return (
    <form action={formAction} className="inline-flex flex-col gap-1">
      {Object.entries(champs).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" disabled={enCours} className={className} title={titre} aria-label={titre}>{children}</button>
      {etat?.point ? <span className="anim-point bg-jaune-signal block size-4 rounded-pastille" aria-hidden /> : null}
      {afficherOk && etat?.ok ? <span className="secondaire" aria-live="polite">{etat.ok}</span> : null}
      {etat?.erreur ? <span className="bg-rose-bulle text-encre secondaire max-w-64 rounded-champ px-3 py-1">{etat.erreur}</span> : null}
    </form>
  );
}
