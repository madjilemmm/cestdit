"use client";

import { useState, type ReactNode } from "react";

/**
 * Carte qui se replie dès qu'on valide une action dessus (ignorer, plus tard, faire un sujet) :
 * l'écran réagit tout de suite, le serveur suit derrière. Les boutons à effet de bord portent `data-sortant`.
 */
export function CarteRapide({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [sortie, setSortie] = useState(false);
  return (
    <li
      className={`${className} ${sortie ? "carte-sortante" : ""}`}
      onSubmitCapture={(e) => {
        const f = e.target as HTMLFormElement;
        if (f.hasAttribute("data-sortant")) setSortie(true);
      }}
    >
      {children}
    </li>
  );
}
