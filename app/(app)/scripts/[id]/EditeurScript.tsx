"use client";

import { useState } from "react";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { enregistrerScript } from "../actions";

type Props = { sujetId: string; modifieLe: string; valeurs: { ils_lont_dit: string; on_texplique: string; cest_dit: string } };

const mots = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

const BLOCS = [
  { cle: "ils_lont_dit", titre: "Ils l'ont dit", aide: "La parole politique, exacte et sourcée. Citations mot pour mot, avec nom, fonction, date et source." },
  { cle: "on_texplique", titre: "On t'explique", aide: "On traduit. Phrases courtes. Chaque terme technique est suivi de sa traduction simple." },
  { cle: "cest_dit", titre: "C'est dit.", aide: "Le dernier mot revient aux jeunes. Une question, un micro tendu, un appel à répondre." },
] as const;

export function EditeurScript({ sujetId, modifieLe, valeurs }: Props) {
  const [texte, setTexte] = useState(valeurs);
  const total = mots(texte.ils_lont_dit) + mots(texte.on_texplique) + mots(texte.cest_dit);
  const secondes = Math.round(total / 2.5); // ~150 mots à la minute à voix haute
  return (
    <FormulaireAction action={enregistrerScript} reinitialiser={false} fermer={false} className="flex flex-col gap-6">
      <input type="hidden" name="sujet_id" value={sujetId} />
      <input type="hidden" name="modifie_le" value={modifieLe} />
      {BLOCS.map((b) => (
        <section key={b.cle} className="carte carte-blanche relative">
          <p className="bandeau mb-2">{b.titre}</p>
          <div className="double-regle mb-3" aria-hidden />
          <p className="secondaire discret mb-3">{b.aide}</p>
          {b.cle === "on_texplique" ? (
            <span className="bg-rose-bulle sticker-texte absolute right-4 top-4 rounded-champ px-3 py-1" style={{ transform: "rotate(var(--rotation-sticker-alt))" }}>Traduction :</span>
          ) : null}
          <textarea
            name={b.cle} rows={9} aria-label={b.titre} className="champ compte-rendu"
            value={texte[b.cle]} onChange={(e) => setTexte({ ...texte, [b.cle]: e.target.value })}
          />
          <p className="secondaire discret mt-2">{mots(texte[b.cle])} mots</p>
        </section>
      ))}
      <p className="texte-fort">
        <span className="surligne px-1">{total} mots</span> · environ {secondes >= 60 ? `${Math.floor(secondes / 60)} min ${secondes % 60} s` : `${secondes} s`} à voix haute
      </p>
    </FormulaireAction>
  );
}
