"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Écran affiché quand une page plante dans le navigateur.
 *  1) Cas le plus courant : le site vient d'être mis à jour et l'onglet garde l'ancienne version du code.
 *     On recharge la page une seule fois, automatiquement, et tout rentre dans l'ordre.
 *  2) Sinon : un message clair, un bouton « Réessayer », et le détail technique à copier.
 */
const MISE_A_JOUR = /ChunkLoadError|Loading chunk|Failed to find Server Action|Failed to fetch dynamically imported|error loading dynamically imported|Importing a module script failed|Server Components render|Minified React error #(418|423|425|310)/i;

export function EcranErreur({ error, reset }: { error: Error & { digest?: string }; reset?: () => void }) {
  const [recharge, setRecharge] = useState(false);

  useEffect(() => {
    console.error(error);
    const message = `${error?.name ?? ""} ${error?.message ?? ""}`;
    try {
      const deja = sessionStorage.getItem("rechargement-auto");
      if (MISE_A_JOUR.test(message) && !deja) {
        sessionStorage.setItem("rechargement-auto", String(Date.now()));
        setRecharge(true);
        window.location.reload();
        return;
      }
      // Une page qui marche à nouveau remet le compteur à zéro après 30 s.
      if (deja && Date.now() - Number(deja) > 30_000) sessionStorage.removeItem("rechargement-auto");
    } catch { /* stockage indisponible : on affiche simplement l'écran d'erreur */ }
  }, [error]);

  if (recharge) {
    return <p className="didascalie p-8" role="status">(Murmures.) Une nouvelle version du site vient d&apos;arriver, on recharge…</p>;
  }

  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-start justify-center gap-4 p-6">
      <h1 className="titre-section">Oups, un accroc.</h1>
      <p className="didascalie">(Brouhaha.)</p>
      <p className="corps">
        Cette page n&apos;a pas pu s&apos;afficher. Ton travail enregistré n&apos;est pas perdu. Essaie de recharger ; si ça recommence,
        envoie-moi le détail ci-dessous.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primaire" onClick={() => (reset ? reset() : window.location.reload())}>Réessayer</button>
        <button type="button" className="btn-secondaire" onClick={() => window.location.reload()}>Recharger la page</button>
        <Link href="/" className="btn-secondaire">Tableau de bord</Link>
      </div>
      <details className="w-full">
        <summary className="corps-fort cursor-pointer">Détail technique (à copier pour moi)</summary>
        <pre className="secondaire carte mt-3 overflow-x-auto whitespace-pre-wrap break-words !p-4">{`${error?.name ?? "Error"}: ${error?.message ?? ""}${error?.digest ? `\ndigest: ${error.digest}` : ""}\n${typeof window !== "undefined" ? window.location.pathname : ""}\n${typeof navigator !== "undefined" ? navigator.userAgent : ""}`}</pre>
      </details>
    </main>
  );
}
