"use client";

import "./globals.css";
import { EcranErreur } from "@/components/EcranErreur";

/** Dernier filet de sécurité : l'erreur a touché la structure même du site. */
export default function ErreurGlobale({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fr">
      <body style={{ background: "#F5F1E8", color: "#14121A", fontFamily: "system-ui, sans-serif" }}>
        <EcranErreur error={error} reset={reset} />
      </body>
    </html>
  );
}
