import { PLATEFORMES } from "@/lib/constantes";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { ajouterPublication } from "@/app/(app)/calendrier/actions";

/** Formulaire « planifier une publication ». Si `sujetId` est donné, le sujet est fixé. */
export function FormulairePublication({ sujetId, sujets, dateParDefaut }: {
  sujetId?: string; sujets?: { id: string; titre: string }[]; dateParDefaut?: string;
}) {
  return (
    <FormulaireAction action={ajouterPublication} envoyer="Planifier">
      {sujetId ? <input type="hidden" name="sujet_id" value={sujetId} /> : (
        <div><label className="etiquette" htmlFor="sujet_id">Sujet</label>
          <select id="sujet_id" name="sujet_id" required className="champ">
            <option value="">Choisis un sujet</option>
            {(sujets ?? []).map((s) => <option key={s.id} value={s.id}>{s.titre}</option>)}
          </select></div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="etiquette" htmlFor="plateforme">Plateforme</label>
          <select id="plateforme" name="plateforme" className="champ">{PLATEFORMES.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}</select></div>
        <div><label className="etiquette" htmlFor="publie_le">Date et heure (heure de Paris)</label>
          <input id="publie_le" name="publie_le" type="datetime-local" required defaultValue={dateParDefaut} className="champ" /></div>
      </div>
      <label className="corps-fort flex items-center gap-2"><input type="checkbox" name="est_couverture" defaultChecked /> C&apos;est une couverture (le visuel de tête)</label>
    </FormulaireAction>
  );
}
