"use client";

import { FORMATS } from "@/lib/constantes";
import { changerFormat } from "./actions";

/** Menu de format : trop petit pour un sticker, donc une pastille Inter (charte §5). */
export function ChoixFormat({ id, valeur }: { id: string; valeur: string | null }) {
  return (
    <form action={changerFormat}>
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`fmt-${id}`}>Format suggéré</label>
      <select
        id={`fmt-${id}`} name="format" defaultValue={valeur ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="pastille cursor-pointer !pr-3"
      >
        <option value="">Choisir un format</option>
        {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
      </select>
    </form>
  );
}
