import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterCorrection, supprimerCorrection } from "./actions";

export const metadata: Metadata = { title: "Registre des corrections" };

export default async function PageCorrections() {
  await exigerProfil();
  const supabase = await createClient();
  const [{ data }, { data: sujets }] = await Promise.all([
    supabase.from("corrections").select("*, auteur:profiles!corrections_corrigee_par_fkey(nom, email)").order("date_erreur", { ascending: false }).limit(300),
    supabase.from("sujets").select("id, titre").order("created_at", { ascending: false }).limit(300),
  ]);
  const lignes = data ?? [];
  return (
    <>
      <PageTitre bandeau="Compte rendu (pas très) intégral" titre="Registre des corrections">
        On se trompe parfois. On le dit, on corrige, on garde la trace : l&apos;erreur, la date, le contenu, la correction.
      </PageTitre>
      <div className="mb-6">
        <Fenetre bouton="Inscrire une correction" titre="Nouvelle correction" large>
          <FormulaireAction action={ajouterCorrection} envoyer="Inscrire">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="etiquette" htmlFor="sujet_id">Contenu concerné</label>
                <select id="sujet_id" name="sujet_id" className="champ"><option value="">Un autre contenu (j'écris son titre)</option>
                  {(sujets ?? []).map((s) => <option key={s.id} value={s.id}>{s.titre}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="date_erreur">Date de l&apos;erreur</label>
                <input id="date_erreur" name="date_erreur" type="date" className="champ" /></div>
            </div>
            <div><label className="etiquette" htmlFor="contenu_titre">Titre du contenu (si pas dans la liste)</label><input id="contenu_titre" name="contenu_titre" className="champ" /></div>
            <div><label className="etiquette" htmlFor="erreur">L&apos;erreur</label><textarea id="erreur" name="erreur" rows={3} required className="champ" /></div>
            <div><label className="etiquette" htmlFor="correction">La correction apportée</label><textarea id="correction" name="correction" rows={3} required className="champ" /></div>
          </FormulaireAction>
        </Fenetre>
      </div>
      {lignes.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="flex flex-col gap-4">
          {lignes.map((c) => (
            <li key={c.id} className="carte carte-blanche flex flex-col gap-3">
              <p className="bandeau">{formaterDate(c.date_erreur)} · {c.sujet_id ? <Link href={`/sujets/${c.sujet_id}`} className="underline underline-offset-2">{c.contenu_titre ?? "Contenu"}</Link> : (c.contenu_titre ?? "Contenu")}</p>
              <div className="double-regle" aria-hidden />
              <div className="grid gap-4 md:grid-cols-2">
                <div><p className="bandeau mb-1">L&apos;erreur</p><p className="compte-rendu">{c.erreur}</p></div>
                <div><p className="bandeau mb-1">La correction</p><p className="compte-rendu"><span className="surligne">{c.correction}</span></p></div>
              </div>
              <form action={supprimerCorrection} className="self-end">
                <input type="hidden" name="id" value={c.id} />
                <button className="btn-secondaire !min-h-9 !px-3 !text-[14px]">Retirer du registre</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
