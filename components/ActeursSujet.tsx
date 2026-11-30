import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { majActeurs } from "@/app/(app)/pluralisme/actions";
import { createClient } from "@/lib/supabase/server";

type Acteur = { id: string; nom: string; type: string; camp: { id: string; nom: string; ordre: number } | null };

/**
 * Qui est cité dans ce contenu ? Pas de couleur ici : tous les noms sont traités pareil,
 * rangés par camp (du plus à gauche au plus à droite) puis par ordre alphabétique.
 */
export async function ActeursSujet({ sujetId }: { sujetId: string }) {
  const supabase = await createClient();
  const [{ data: acteurs }, { data: choisis }] = await Promise.all([
    supabase.from("acteurs_politiques").select("id, nom, type, camp:camps(id, nom, ordre)").order("nom"),
    supabase.from("contenu_acteurs").select("acteur_id").eq("sujet_id", sujetId),
  ]);
  const liste = (acteurs ?? []) as unknown as Acteur[];
  const ids = new Set((choisis ?? []).map((c) => c.acteur_id as string));
  const camps = [...new Map(liste.map((a) => [a.camp?.id ?? "aucun", a.camp])).entries()]
    .sort((a, b) => (a[1]?.ordre ?? 999) - (b[1]?.ordre ?? 999));

  if (liste.length === 0) return <Didascalie>{DIDASCALIES.vide}</Didascalie>;
  return (
    <FormulaireAction action={majActeurs} envoyer="Enregistrer" fermer={false} reinitialiser={false} className="flex flex-col gap-4">
      <input type="hidden" name="sujet_id" value={sujetId} />
      <div className="flex max-h-72 flex-col gap-4 overflow-y-auto pr-1">
        {camps.map(([cle, camp]) => (
          <fieldset key={cle}>
            <legend className="bandeau mb-2">{camp?.nom ?? "Sans camp"}</legend>
            <ul className="flex flex-col gap-1">
              {liste.filter((a) => (a.camp?.id ?? "aucun") === cle).map((a) => (
                <li key={a.id}><label className="corps flex items-center gap-2">
                  <input type="checkbox" name="acteur" value={a.id} defaultChecked={ids.has(a.id)} /> {a.nom}
                </label></li>
              ))}
            </ul>
          </fieldset>
        ))}
      </div>
    </FormulaireAction>
  );
}
