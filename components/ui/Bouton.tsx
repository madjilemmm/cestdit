"use client";

import { useFormStatus } from "react-dom";

/**
 * Bouton d'envoi : dès le clic, il montre qu'il travaille (petit rond qui tourne) et ne peut pas être
 * cliqué deux fois. À utiliser dans tout formulaire branché sur une action serveur.
 */
export function Bouton({ children, className = "", disabled, ...reste }: React.ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button {...reste} disabled={disabled || pending} aria-busy={pending} className={`${className} ${pending ? "is-pending" : ""}`}>
      {children}
    </button>
  );
}
