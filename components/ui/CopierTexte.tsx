"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copie un texte dans le presse-papier (éléments de langage, liens…). */
export function CopierTexte({ texte, libelle = "Copier", className = "btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]" }: { texte: string; libelle?: string; className?: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <button
      type="button" className={className}
      onClick={async () => {
        try { await navigator.clipboard.writeText(texte); setCopie(true); setTimeout(() => setCopie(false), 2200); } catch { /* presse-papier indisponible */ }
      }}
    >
      {copie ? <Check size={16} strokeWidth={2.4} aria-hidden /> : <Copy size={16} strokeWidth={2.4} aria-hidden />}
      {copie ? "Copié" : libelle}
    </button>
  );
}
