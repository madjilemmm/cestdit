"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MessageErreur } from "@/components/EcranBleu";
import { Tampon } from "@/components/Tampon";
import { demanderReinitialisation, type EtatOubli } from "./actions";

export function FormulaireOubli() {
  const [etat, action, enCours] = useActionState<EtatOubli, FormData>(demanderReinitialisation, null);

  if (etat?.envoye) {
    return (
      <div className="carte !bg-papier flex flex-col items-start gap-4">
        <Tampon>Inscrit au compte rendu</Tampon>
        <p className="corps">
          Si cette adresse fait partie de l&apos;équipe, un email arrive dans quelques minutes. Clique sur le lien
          pour choisir un nouveau mot de passe.
        </p>
        <Link href="/login" className="btn-secondaire">Retour à la connexion</Link>
      </div>
    );
  }

  return (
    <form action={action} className="carte !bg-papier flex flex-col gap-5" noValidate>
      <h1 className="titre-section">Mot de passe oublié</h1>
      <p className="corps">Écris ton email. On t&apos;envoie un lien pour en choisir un nouveau.</p>
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}
      <div>
        <label htmlFor="email" className="etiquette">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="champ" />
      </div>
      <button type="submit" className="btn-primaire w-full" disabled={enCours}>
        {enCours ? "Un instant…" : "Envoyer le lien"}
      </button>
      <Link href="/login" className="corps-fort text-bleu-direct self-center underline underline-offset-4">
        Retour à la connexion
      </Link>
    </form>
  );
}
