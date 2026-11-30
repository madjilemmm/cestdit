import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterSource, basculerSource, supprimerSource } from "./actions";
import { Bouton } from "@/components/ui/Bouton";

export const metadata: Metadata = { title: "Sources RSS" };

export default async function PageSourcesFlux() {
  await exigerProfil();
  const supabase = await createClient();
  const { data } = await supabase.from("sources_flux").select("*").order("actif", { ascending: false }).order("nom");
  const sources = data ?? [];

  return (
    <>
      <PageTitre titre="Sources RSS" action={
          <Fenetre bouton="Ajouter une source" titre="Nouvelle source">
          <FormulaireAction action={ajouterSource} envoyer="Ajouter">
            <div><label className="etiquette" htmlFor="nom">Nom</label><input id="nom" name="nom" required className="champ" placeholder="Le Média — Politique" /></div>
            <div><label className="etiquette" htmlFor="url_flux">Adresse du flux RSS</label><input id="url_flux" name="url_flux" type="url" required className="champ" placeholder="https://…/rss.xml" /></div>
            <div><label className="etiquette" htmlFor="url_site">Site (facultatif)</label><input id="url_site" name="url_site" type="url" className="champ" /></div>
            <div><label className="etiquette" htmlFor="note">Note (facultatif)</label><input id="note" name="note" className="champ" /></div>
          </FormulaireAction>
        </Fenetre>
        }>
        Les médias dont on lit les articles. Désactive plutôt que supprimer.
      </PageTitre>
      <div className="mb-6 flex flex-wrap gap-3">
        
        <Link href="/flux" className="btn-secondaire">Retour au flux</Link>
      </div>

      {sources.length === 0 ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie></div>
      ) : (
        <ul className="flex flex-col gap-3">
          {sources.map((s) => (
            <li key={s.id} className="carte flex flex-wrap items-center justify-between gap-4 !p-5">
              <div className="min-w-0">
                <p className="corps-fort">{s.nom} {s.actif ? null : <span className="pastille ml-2">Désactivée</span>}</p>
                {s.note ? <p className="secondaire discret">{s.note}</p> : null}
                <p className="source mt-1 break-all">{s.url_flux}</p>
                <p className="secondaire discret mt-1">
                  {s.derniere_erreur
                    ? <span className="bg-rose-bulle rounded-champ px-2 py-0.5">Dernière erreur : {s.derniere_erreur}</span>
                    : <>Dernière lecture : {formaterDate(s.derniere_maj, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</>}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={basculerSource}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="actif" value={String(!s.actif)} />
                  <Bouton className="btn-secondaire">{s.actif ? "Désactiver" : "Activer"}</Bouton>
                </form>
                <Fenetre variante="secondaire" bouton="Supprimer" titre={`Supprimer ${s.nom} ?`}>
                  <p className="corps mb-4">Ses dépêches déjà reçues restent dans le flux. Tu peux aussi seulement la désactiver.</p>
                  <form action={supprimerSource} className="flex justify-end">
                    <input type="hidden" name="id" value={s.id} />
                    <Bouton className="btn-tampon px-5 py-3">Supprimer</Bouton>
                  </form>
                </Fenetre>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
