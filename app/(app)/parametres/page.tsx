import type { Metadata } from "next";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { FORMATS, formatPar } from "@/lib/constantes";
import { lireParametres, PARAMETRES } from "@/lib/parametres";
import { exigerAdmin } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterMotCle, enregistrerReglages, majMotCle, supprimerMotCle } from "./actions";

export const metadata: Metadata = { title: "Paramètres" };

const CATEGORIES = [
  { id: "jeunes", nom: "Mots qui parlent aux jeunes", aide: "Bonus fort dans le score." },
  { id: "institutionnel", nom: "Mots de la vie institutionnelle", aide: "Bonus dans le score." },
  { id: "format", nom: "Mots qui suggèrent un format", aide: "Le format qui récolte le plus de points est proposé." },
] as const;

export default async function PageParametres() {
  await exigerAdmin();
  const supabase = await createClient();
  const valeurs = await lireParametres(supabase);
  const { data } = await supabase.from("mots_cles").select("*").order("mot");
  const mots = data ?? [];
  const groupes = [...new Set(PARAMETRES.map((p) => p.groupe))];

  return (
    <>
      <PageTitre bandeau="Réservé aux admins" titre="Paramètres">
        Règle le score du flux et les seuils d&apos;alerte. Un « mot-clé », c&apos;est un mot qui fait monter une dépêche dans la liste.
        Les accents et les majuscules sont ignorés.
      </PageTitre>

      <section className="mb-10">
        <h2 className="titre-section mb-4">Réglages</h2>
        <FormulaireAction action={enregistrerReglages} fermer={false} reinitialiser={false} className="carte carte-blanche flex flex-col gap-6">
          {groupes.map((g) => (
            <fieldset key={g} className="flex flex-col gap-4">
              <legend className="bandeau mb-1">{g}</legend>
              <div className="double-regle" aria-hidden />
              <div className="grid gap-4 md:grid-cols-2">
                {PARAMETRES.filter((p) => p.groupe === g).map((p) => (
                  <div key={p.cle}>
                    <label className="etiquette" htmlFor={p.cle}>{p.nom}</label>
                    <input id={p.cle} name={p.cle} type="number" step="any" min="0" defaultValue={valeurs[p.cle]} className="champ" />
                    <p className="secondaire discret mt-1">{p.aide}</p>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </FormulaireAction>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="titre-section">Mots-clés</h2>
          <Fenetre bouton="Ajouter un mot-clé" titre="Nouveau mot-clé">
            <FormulaireAction action={ajouterMotCle} envoyer="Ajouter">
              <div><label className="etiquette" htmlFor="mot">Mot ou expression</label><input id="mot" name="mot" required className="champ" placeholder="service civique" /></div>
              <div><label className="etiquette" htmlFor="categorie">Catégorie</label>
                <select id="categorie" name="categorie" className="champ">
                  {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select></div>
              <div><label className="etiquette" htmlFor="format">Format (seulement pour « suggère un format »)</label>
                <select id="format" name="format" className="champ"><option value="">—</option>{FORMATS.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="poids">Poids (points)</label><input id="poids" name="poids" type="number" defaultValue={5} className="champ" /></div>
            </FormulaireAction>
          </Fenetre>
        </div>

        <div className="flex flex-col gap-6">
          {CATEGORIES.map((c) => (
            <div key={c.id} className="carte carte-blanche">
              <h3 className="titre-carte">{c.nom}</h3>
              <p className="secondaire discret mb-4">{c.aide}</p>
              <ul className="flex flex-col gap-2">
                {mots.filter((m) => m.categorie === c.id).map((m) => (
                  <li key={m.id} className="border-trait-papier flex flex-wrap items-center gap-3 border-b-2 pb-2 last:border-0">
                    <form action={majMotCle} className="flex flex-1 flex-wrap items-center gap-3">
                      <input type="hidden" name="id" value={m.id} />
                      <span className="corps-fort min-w-40 flex-1">
                        {m.mot} {m.format ? <span className="pastille ml-2">{formatPar(m.format)?.nom}</span> : null}
                      </span>
                      <label className="secondaire flex items-center gap-2">Poids
                        <input name="poids" type="number" defaultValue={m.poids} className="champ !min-h-9 !w-20 !py-1" />
                      </label>
                      <label className="secondaire flex items-center gap-2">
                        <input name="actif" type="checkbox" defaultChecked={m.actif} /> Actif
                      </label>
                      <button className="btn-secondaire !min-h-9 !px-4 !text-[14px]">Enregistrer</button>
                    </form>
                    <form action={supprimerMotCle}>
                      <input type="hidden" name="id" value={m.id} />
                      <button className="btn-danger !min-h-9 !px-4 !text-[14px]" aria-label={`Supprimer ${m.mot}`}>Supprimer</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
