"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { MessageErreur } from "@/components/EcranBleu";
import { Tampon } from "@/components/Tampon";
import type { Etat } from "@/lib/types-actions";
import { useFermerFenetre } from "./Fenetre";

/**
 * Formulaire branché sur une action serveur : affiche l'erreur (pastille rose),
 * le tampon « Inscrit au compte rendu » après un enregistrement, et ferme la fenêtre.
 */
export function FormulaireAction({
  action, children, envoyer = "Enregistrer", className = "flex flex-col gap-4", reinitialiser = true, fermer = true,
}: {
  action: (prev: Etat, f: FormData) => Promise<Etat>;
  children: ReactNode; envoyer?: string; className?: string; reinitialiser?: boolean; fermer?: boolean;
}) {
  const [etat, formAction, enCours] = useActionState<Etat, FormData>(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const fermerFenetre = useFermerFenetre();

  useEffect(() => {
    if (!etat?.ok) return;
    if (reinitialiser) ref.current?.reset();
    if (fermer) {
      const t = setTimeout(fermerFenetre, 700);
      return () => clearTimeout(t);
    }
  }, [etat, reinitialiser, fermer, fermerFenetre]);

  return (
    <form ref={ref} action={formAction} className={className}>
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primaire" disabled={enCours}>{enCours ? "Un instant…" : envoyer}</button>
        {etat?.ok ? (
          <span className="flex items-center gap-3">
            {etat.point ? <span className="anim-point bg-jaune-signal block size-6 rounded-pastille" aria-hidden /> : null}
            <Tampon>Inscrit au compte rendu</Tampon>
          </span>
        ) : null}
      </div>
    </form>
  );
}
