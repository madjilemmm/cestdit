"use client";

import { useId, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Un lien d'invitation prêt à copier. */
export function CopierLien({ lien }: { lien: string }) {
  const [copie, setCopie] = useState(false);
  const champ = useId();
  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
    } catch {
      // Navigateur sans accès au presse-papier : on sélectionne le champ pour que « copier » marche à la main.
      (document.getElementById(champ) as HTMLInputElement | null)?.select();
      return;
    }
    setCopie(true);
    setTimeout(() => setCopie(false), 2500);
  }
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <label className="sr-only" htmlFor={champ}>Lien d&apos;invitation</label>
      <input id={champ} readOnly value={lien} onFocus={(e) => e.currentTarget.select()} className="champ min-w-0 flex-1 !text-[14px]" />
      <button type="button" onClick={copier} className="btn-primaire shrink-0">
        {copie ? <Check size={18} strokeWidth={2.4} aria-hidden /> : <Copy size={18} strokeWidth={2.4} aria-hidden />}
        {copie ? "Copié" : "Copier le lien"}
      </button>
    </div>
  );
}
