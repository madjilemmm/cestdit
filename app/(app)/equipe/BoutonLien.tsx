"use client";

import { useActionState } from "react";
import { Link2 } from "lucide-react";
import { MessageErreur } from "@/components/EcranBleu";
import { CopierLien } from "./CopierLien";
import { lienPourMembre, type EtatEquipe } from "./actions";

/** Crée un nouveau lien pour un membre (invitation pas reçue, mot de passe oublié…). */
export function BoutonLien({ id }: { id: string }) {
  const [etat, action, enCours] = useActionState<EtatEquipe, FormData>(lienPourMembre, null);
  return (
    <form action={action} className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn-secondaire" disabled={enCours}>
        <Link2 size={18} strokeWidth={2.4} aria-hidden />{enCours ? "Un instant…" : "Nouveau lien"}
      </button>
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}
      {etat?.lien ? (
        <div className="flex w-full flex-col gap-1 sm:w-96">
          <p className="secondaire">{etat.ok}</p>
          <CopierLien lien={etat.lien} />
        </div>
      ) : null}
    </form>
  );
}
