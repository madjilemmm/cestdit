"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { MessageErreur } from "@/components/EcranBleu";
import { connexion, type EtatConnexion } from "./actions";

export function FormulaireConnexion({ lienInvalide }: { lienInvalide: boolean }) {
  const router = useRouter();
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(connexion, null);

  // Connexion réussie : le point final tombe, puis on entre.
  useEffect(() => {
    if (!etat?.ok) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => {
      router.replace("/");
      router.refresh();
    }, reduit ? 0 : 650);
    return () => clearTimeout(t);
  }, [etat, router]);

  if (etat?.ok) {
    return (
      <div className="carte !bg-papier flex flex-col items-center gap-3 py-10 text-center" role="status">
        <span className="anim-point bg-jaune-signal block size-14 rounded-pastille" aria-hidden />
        <p className="titre-carte">C&apos;est dit.</p>
        <p className="didascalie discret">(Murmures.)</p>
      </div>
    );
  }

  return (
    <form action={action} className="carte !bg-papier flex flex-col gap-5" noValidate>
      <h1 className="titre-section">Connexion</h1>

      {lienInvalide && !etat?.erreur ? (
        <MessageErreur>Ce lien ne marche plus. Demande-en un nouveau.</MessageErreur>
      ) : null}
      {etat?.erreur ? <MessageErreur>{etat.erreur}</MessageErreur> : null}

      <div>
        <label htmlFor="email" className="etiquette">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="champ" placeholder="toi@cestdit.fr" />
      </div>
      <div>
        <label htmlFor="motDePasse" className="etiquette">Mot de passe</label>
        <input id="motDePasse" name="motDePasse" type="password" autoComplete="current-password" required className="champ" />
      </div>

      <button type="submit" className="btn-primaire w-full" disabled={enCours}>
        {enCours ? "Un instant…" : "Entrer"}
      </button>

      <Link href="/mot-de-passe-oublie" className="corps-fort text-bleu-direct self-center underline underline-offset-4">
        Mot de passe oublié ?
      </Link>
    </form>
  );
}
