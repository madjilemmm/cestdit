"use client";

import { useActionState } from "react";
import { MessageErreur } from "@/components/EcranBleu";
import { Tampon } from "@/components/Tampon";
import { CopierLien } from "./CopierLien";
import { inviter, type EtatEquipe } from "./actions";

export function FormulaireInvitation() {
  const [etat, action, enCours] = useActionState<EtatEquipe, FormData>(inviter, null);
  return (
    <form action={action} className="carte flex flex-col gap-4">
      <h2 className="titre-carte">Invite quelqu&apos;un</h2>
      <p className="corps discret">
        Tu obtiens un lien à envoyer toi-même (message, WhatsApp, Signal…). La personne clique, choisit son mot de passe, et entre comme « membre ».
      </p>
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}
      {etat?.ok ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Tampon>Inscrit au compte rendu</Tampon>
            <span className="corps-fort">{etat.ok}</span>
          </div>
          {etat.lien ? (
            <>
              <CopierLien lien={etat.lien} />
              <p className="secondaire discret">Le lien ne marche qu&apos;une fois et expire au bout d&apos;un moment : envoie-le tout de suite.</p>
            </>
          ) : null}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nom" className="etiquette">Prénom et nom (facultatif)</label>
          <input id="nom" name="nom" type="text" autoComplete="off" className="champ" />
        </div>
        <div>
          <label htmlFor="email-invit" className="etiquette">Email de la personne</label>
          <input id="email-invit" name="email" type="email" autoComplete="off" required className="champ" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" name="mode" value="lien" className="btn-primaire" disabled={enCours}>
          {enCours ? "Un instant…" : "Créer le lien d'invitation"}
        </button>
        <button type="submit" name="mode" value="email" className="btn-secondaire" disabled={enCours}>Envoyer par email</button>
      </div>
      <p className="secondaire discret">L&apos;envoi par email n&apos;arrive que si un service d&apos;emails est branché (voir le README, « Emails »).</p>
    </form>
  );
}
