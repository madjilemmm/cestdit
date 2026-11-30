"use client";

import { useActionState } from "react";
import { MessageErreur } from "@/components/EcranBleu";
import { LONGUEUR_MIN } from "@/lib/mot-de-passe";
import { definirMotDePasse, type EtatMotDePasse } from "./actions";

export function FormulaireNouveau() {
  const [etat, action, enCours] = useActionState<EtatMotDePasse, FormData>(definirMotDePasse, null);
  return (
    <form action={action} className="carte !bg-papier flex flex-col gap-5" noValidate>
      <h1 className="titre-section">Ton mot de passe</h1>
      <p className="corps">Choisis-en un nouveau. Au moins {LONGUEUR_MIN} caractères.</p>
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}
      <div>
        <label htmlFor="motDePasse" className="etiquette">Nouveau mot de passe</label>
        <input id="motDePasse" name="motDePasse" type="password" autoComplete="new-password" minLength={LONGUEUR_MIN} required className="champ" />
      </div>
      <div>
        <label htmlFor="confirmation" className="etiquette">Encore une fois</label>
        <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required className="champ" />
      </div>
      <button type="submit" className="btn-primaire w-full" disabled={enCours}>
        {enCours ? "Un instant…" : "Enregistrer et entrer"}
      </button>
    </form>
  );
}
