import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, MapPin } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDateHeure } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterEvenement, supprimerEvenement } from "./actions";

export const metadata: Metadata = { title: "Agenda politique" };

const TYPES_AGENDA = [
  { id: "vote", nom: "Vote" }, { id: "debat", nom: "Débat" }, { id: "election", nom: "Élection" },
  { id: "echeance", nom: "Échéance" }, { id: "autre", nom: "Autre" },
];

export default async function PageAgenda({ searchParams }: { searchParams: Promise<{ passe?: string; type?: string }> }) {
  await exigerProfil();
  const { passe, type } = await searchParams;
  const supabase = await createClient();
  const maintenant = new Date().toISOString();
  let req = supabase.from("agenda").select("*");
  if (type) req = req.eq("type", type);
  req = passe === "1" ? req.lt("date_debut", maintenant).order("date_debut", { ascending: false }) : req.gte("date_debut", maintenant).order("date_debut");
  const { data } = await req.limit(200);
  const lignes = data ?? [];
  return (
    <>
      <PageTitre bandeau="Les dates à ne pas rater" titre="Agenda politique">
        Votes, débats, élections, échéances. Saisie à la main pour l&apos;instant : aucune source gratuite fiable d&apos;import n&apos;est branchée.
      </PageTitre>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Fenetre bouton="Ajouter une date" titre="Nouvelle date" large>
          <FormulaireAction action={ajouterEvenement} envoyer="Ajouter">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="etiquette" htmlFor="titre">Titre</label><input id="titre" name="titre" required className="champ" placeholder="Vote du budget à l'Assemblée" /></div>
              <div><label className="etiquette" htmlFor="type">Type</label>
                <select id="type" name="type" className="champ">{TYPES_AGENDA.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="date_debut">Début (heure de Paris)</label><input id="date_debut" name="date_debut" type="datetime-local" required className="champ" /></div>
              <div><label className="etiquette" htmlFor="date_fin">Fin (facultatif)</label><input id="date_fin" name="date_fin" type="datetime-local" className="champ" /></div>
              <div><label className="etiquette" htmlFor="lieu">Lieu</label><input id="lieu" name="lieu" className="champ" /></div>
              <div><label className="etiquette" htmlFor="lien">Lien</label><input id="lien" name="lien" type="url" className="champ" placeholder="https://…" /></div>
            </div>
            <div><label className="etiquette" htmlFor="description">Pourquoi ça compte</label><textarea id="description" name="description" rows={3} className="champ" /></div>
          </FormulaireAction>
        </Fenetre>
        <Link href="/agenda" className={`pastille !min-h-9 !px-4 !text-[14px] ${passe !== "1" ? "pastille-encre" : ""}`}>À venir</Link>
        <Link href="/agenda?passe=1" className={`pastille !min-h-9 !px-4 !text-[14px] ${passe === "1" ? "pastille-encre" : ""}`}>Passées</Link>
      </div>
      {lignes.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="flex flex-col gap-3">
          {lignes.map((e) => (
            <li key={e.id} className="carte carte-blanche flex flex-wrap items-start justify-between gap-4 !p-5">
              <div className="min-w-0 flex-1">
                <p className="bandeau mb-1">{TYPES_AGENDA.find((t) => t.id === e.type)?.nom} · {formaterDateHeure(e.date_debut)}</p>
                <h2 className="titre-carte mb-1">{e.titre}</h2>
                {e.description ? <p className="corps discret">{e.description}</p> : null}
                <p className="source mt-2 flex flex-wrap items-center gap-3">
                  {e.lieu ? <span className="inline-flex items-center gap-1"><MapPin size={12} strokeWidth={2.4} aria-hidden />{e.lieu}</span> : null}
                  {e.lien ? <a href={e.lien} target="_blank" rel="noopener noreferrer" className="text-bleu-direct inline-flex items-center gap-1 underline">Source <ExternalLink size={12} strokeWidth={2.4} aria-hidden /></a> : null}
                </p>
              </div>
              <form action={supprimerEvenement}><input type="hidden" name="id" value={e.id} />
                <button className="btn-secondaire !min-h-9 !px-3 !text-[14px]">Retirer</button></form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
