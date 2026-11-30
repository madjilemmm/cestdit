"use client";

import { useActionState } from "react";
import { MessageErreur } from "@/components/EcranBleu";
import { Tampon } from "@/components/Tampon";
import { inviter, type EtatEquipe } from "./actions";

export function FormulaireInvitation() {
  const [etat, action, enCours] = useActionState<EtatEquipe, FormData>(inviter, null);
  return (
    <form action={action} className="carte carte-blanche flex flex-col gap-4" key={etat?.ok ?? "form"}>
      <h2 className="titre-carte">Invite quelqu&apos;un</h2>
      <p className="secondaire discret">
        La personne reçoit un email avec un lien pour choisir son mot de passe. Elle entre comme « membre ».
      </p>
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}
      {etat?.ok ? (
        <div className="flex flex-wrap items-center gap-3">
          <Tampon>Inscrit au compte rendu</Tampon>
          <span className="corps-fort">{etat.ok}</span>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nom" className="etiquette">Prénom et nom (facultatif)</label>
          <input id="nom" name="nom" type="text" autoComplete="off" className="champ" />
        </div>
        <div>
          <label htmlFor="email-invit" className="etiquette">Email</label>
          <input id="email-invit" name="email" type="email" autoComplete="off" required className="champ" />
        </div>
      </div>
      <button type="submit" className="btn-primaire self-start" disabled={enCours}>
        {enCours ? "Un instant…" : "Envoyer l'invitation"}
      </button>
    </form>
  );
}
