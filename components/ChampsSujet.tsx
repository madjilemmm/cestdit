import { CONCEPTS, FORMATS, PRIORITES } from "@/lib/constantes";
import type { Membre } from "@/lib/equipe";

type Valeurs = {
  titre?: string; angle?: string | null; format?: string | null; concept?: string | null;
  priorite?: string; responsable_id?: string | null; date_prevue?: string | null;
};

/**
 * Champs d'un sujet. `simple` = juste de quoi démarrer (titre + format) ;
 * le reste (responsable, date, angle, concept, priorité) se remplit sur la fiche.
 */
export function ChampsSujet({ v = {}, membres, simple = false, extra }: { v?: Valeurs; membres: Membre[]; simple?: boolean; extra?: React.ReactNode }) {
  return (
    <>
      <div>
        <label className="etiquette" htmlFor="titre">Le sujet en une phrase</label>
        <input id="titre" name="titre" required defaultValue={v.titre ?? ""} className="champ" placeholder="Ce qu'il faut comprendre sur…" />
      </div>
      <div>
        <label className="etiquette" htmlFor="format">Format</label>
        <select id="format" name="format" defaultValue={v.format ?? ""} className="champ">
          <option value="">Je choisirai plus tard</option>
          {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.nom} — {f.sens}</option>)}
        </select>
      </div>

      {!simple ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="etiquette" htmlFor="responsable_id">Qui s&apos;en occupe</label>
              <select id="responsable_id" name="responsable_id" defaultValue={v.responsable_id ?? ""} className="champ">
                <option value="">Personne pour l&apos;instant</option>
                {membres.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="etiquette" htmlFor="date_prevue">Pour quand</label>
              <input id="date_prevue" name="date_prevue" type="date" defaultValue={v.date_prevue ?? ""} className="champ" />
            </div>
          </div>
          {extra}
          <details open={Boolean(v.angle || v.concept)}>
            <summary className="corps-fort cursor-pointer">Plus de détails (angle, concept, priorité)</summary>
            <div className="mt-4 flex flex-col gap-4">
              <div>
                <label className="etiquette" htmlFor="angle">L&apos;angle : ce qu&apos;on veut dire, et pourquoi ça touche les jeunes</label>
                <textarea id="angle" name="angle" rows={3} defaultValue={v.angle ?? ""} className="champ" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="etiquette" htmlFor="concept">Concept graphique</label>
                  <select id="concept" name="concept" defaultValue={v.concept ?? ""} className="champ">
                    <option value="">À choisir</option>
                    {CONCEPTS.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.nom} ({c.sens})</option>)}
                  </select>
                </div>
                <div>
                  <label className="etiquette" htmlFor="priorite">Priorité</label>
                  <select id="priorite" name="priorite" defaultValue={v.priorite ?? "normale"} className="champ">
                    {PRIORITES.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </details>
        </>
      ) : null}
    </>
  );
}
