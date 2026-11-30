import { Check, Trash2 } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { FormulairePublication } from "@/components/FormulairePublication";
import { Fenetre } from "@/components/ui/Fenetre";
import { marquerEffectuee, supprimerPublication } from "@/app/(app)/calendrier/actions";
import { formaterDateHeure, plateformePar } from "@/lib/constantes";
import { createClient } from "@/lib/supabase/server";
import { Bouton } from "@/components/ui/Bouton";

/** Les publications prévues d'un sujet (et le formulaire pour en ajouter). */
export async function PublicationsSujet({ sujetId }: { sujetId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("publications").select("*").eq("sujet_id", sujetId).order("publie_le");
  const pubs = data ?? [];
  return (
    <div className="flex flex-col gap-4">
      {pubs.length === 0 ? <Didascalie>{DIDASCALIES.vide}</Didascalie> : (
        <ul className="flex flex-col gap-2">
          {pubs.map((p) => (
            <li key={p.id} className="border-trait-papier flex flex-wrap items-center justify-between gap-3 border-b-2 pb-2">
              <span className="corps-fort">{plateformePar(p.plateforme)?.nom} · {formaterDateHeure(p.publie_le)}
                {p.effectuee ? <span className="pastille pastille-menthe ml-2">Publiée</span> : null}</span>
              <span className="flex gap-2">
                <form action={marquerEffectuee}>
                  <input type="hidden" name="id" value={p.id} /><input type="hidden" name="sujet_id" value={sujetId} />
                  <input type="hidden" name="effectuee" value={String(!p.effectuee)} />
                  <Bouton className="btn-secondaire !min-h-11 lg:!min-h-9 !px-3 !text-[14px]"><Check size={16} strokeWidth={2.4} aria-hidden />{p.effectuee ? "Pas encore" : "C'est publié"}</Bouton>
                </form>
                <form action={supprimerPublication}>
                  <input type="hidden" name="id" value={p.id} /><input type="hidden" name="sujet_id" value={sujetId} />
                  <Bouton className="btn-secondaire !min-h-11 lg:!min-h-9 !px-3" aria-label="Retirer cette publication"><Trash2 size={16} strokeWidth={2.4} aria-hidden /></Bouton>
                </form>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div><Fenetre bouton="Planifier une publication" titre="Planifier une publication" variante="secondaire">
        <FormulairePublication sujetId={sujetId} />
      </Fenetre></div>
    </div>
  );
}
