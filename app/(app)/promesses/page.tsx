import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Point } from "@/components/Point";
import { Tampon } from "@/components/Tampon";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterPromesse, changerStatutPromesse, supprimerPromesse } from "./actions";

export const metadata: Metadata = { title: "Tracker de promesses" };

const STATUTS = [
  { id: "en_cours", nom: "En cours" }, { id: "tenue", nom: "Tenue" },
  { id: "abandonnee", nom: "Abandonnée" }, { id: "non_tenue", nom: "Non tenue" },
];

export default async function PagePromesses({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await exigerProfil();
  const { statut } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("promesses").select("*").order("date_promesse", { ascending: false }).limit(300);
  const toutes = data ?? [];
  const liste = statut ? toutes.filter((p) => p.statut === statut) : toutes;
  const compte = (s: string) => toutes.filter((p) => p.statut === s).length;

  return (
    <>
      <PageTitre bandeau="Prédit." titre="Tracker de promesses">
        Ce qui a été promis, par qui, quand, et où ça en est. Chaque promesse a ses sources.
      </PageTitre>

      <section className="bg-encre text-papier rounded-carte mb-8 flex flex-wrap items-start justify-around gap-6 p-6" aria-label="Bilan">
        {STATUTS.map((s) => <div key={s.id} className="text-papier"><Point valeur={compte(s.id)} libelle={s.nom} taille={84} /></div>)}
      </section>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Fenetre bouton="Suivre une promesse" titre="Nouvelle promesse" large>
          <FormulaireAction action={ajouterPromesse} envoyer="Suivre">
            <div><label className="etiquette" htmlFor="promesse">La promesse (mot pour mot, si possible)</label><textarea id="promesse" name="promesse" rows={3} required className="champ" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="etiquette" htmlFor="auteur">Qui</label><input id="auteur" name="auteur" required className="champ" /></div>
              <div><label className="etiquette" htmlFor="fonction_auteur">Fonction</label><input id="fonction_auteur" name="fonction_auteur" className="champ" /></div>
              <div><label className="etiquette" htmlFor="date_promesse">Date</label><input id="date_promesse" name="date_promesse" type="date" required className="champ" /></div>
              <div><label className="etiquette" htmlFor="statut">Où ça en est</label>
                <select id="statut" name="statut" className="champ">{STATUTS.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}</select></div>
            </div>
            <div><label className="etiquette" htmlFor="sources">Sources (une par ligne : « Titre | https://lien »)</label>
              <textarea id="sources" name="sources" rows={3} required className="champ" placeholder="Le Monde, 3 mars | https://…" /></div>
            <div><label className="etiquette" htmlFor="notes">Notes</label><textarea id="notes" name="notes" rows={2} className="champ" /></div>
          </FormulaireAction>
        </Fenetre>
        <Link href="/promesses" className={`pastille !min-h-9 !px-4 !text-[14px] ${!statut ? "pastille-encre" : ""}`}>Toutes</Link>
        {STATUTS.map((s) => <Link key={s.id} href={`/promesses?statut=${s.id}`} className={`pastille !min-h-9 !px-4 !text-[14px] ${statut === s.id ? "pastille-encre" : ""}`}>{s.nom}</Link>)}
      </div>

      {liste.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="flex flex-col gap-4">
          {liste.map((p) => {
            const sources = (p.sources as { titre: string; url: string | null }[]) ?? [];
            return (
              <li key={p.id} className="carte carte-blanche relative flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="bandeau mb-2">{formaterDate(p.date_promesse)} · {p.auteur}{p.fonction_auteur ? `, ${p.fonction_auteur}` : ""}</p>
                    <p className="citation">«&nbsp;{p.promesse}&nbsp;»</p>
                  </div>
                  {p.statut === "tenue" ? <Tampon animer={false}>Tenue</Tampon> : null}
                  {p.statut === "abandonnee" ? <Tampon ton="orange" animer={false}>Abandonnée</Tampon> : null}
                  {p.statut === "non_tenue" ? <Tampon ton="orange" animer={false}>Non tenue</Tampon> : null}
                  {p.statut === "en_cours" ? <span className="pastille pastille-jaune">En cours</span> : null}
                </div>
                {p.notes ? <p className="corps discret">{p.notes}</p> : null}
                <p className="source flex flex-wrap items-center gap-3">
                  {sources.map((s, i) => s.url
                    ? <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="text-bleu-direct inline-flex items-center gap-1 underline">Source : {s.titre} <ExternalLink size={12} strokeWidth={2.4} aria-hidden /></a>
                    : <span key={i}>Source : {s.titre}</span>)}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <form action={changerStatutPromesse} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <label className="sr-only" htmlFor={`st-${p.id}`}>Statut</label>
                    <select id={`st-${p.id}`} name="statut" defaultValue={p.statut} className="champ !min-h-9 !w-auto !py-1">{STATUTS.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}</select>
                    <button className="btn-secondaire !min-h-9 !px-3 !text-[14px]">Mettre à jour</button>
                  </form>
                  <form action={supprimerPromesse}><input type="hidden" name="id" value={p.id} /><button className="btn-secondaire !min-h-9 !px-3 !text-[14px]">Retirer</button></form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
