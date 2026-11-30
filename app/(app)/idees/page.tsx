import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Lightbulb, Sparkles, Undo2, X } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { StickerFormat } from "@/components/StickerFormat";
import { Bouton } from "@/components/ui/Bouton";
import { BoutonResultat } from "@/components/ui/BoutonResultat";
import { CarteRapide } from "@/components/ui/CarteRapide";
import { iaConfiguree } from "@/lib/ia/client";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ecarterIdee, nouvellesIdees, remettreIdee, retenirIdee } from "./actions";

export const metadata: Metadata = { title: "Idées du jour" };
export const maxDuration = 60;

type Idee = {
  id: string; jour: string; titre: string; angle: string | null; format: string | null; pourquoi: string | null;
  urgence: "aujourdhui" | "semaine"; sources: { titre: string; url: string }[]; methode: "ia" | "regles";
  statut: "proposee" | "retenue" | "ecartee"; sujet_id: string | null;
};

const ONGLETS = [{ id: "proposee", nom: "À regarder" }, { id: "retenue", nom: "Retenues" }, { id: "ecartee", nom: "Écartées" }] as const;

export default async function PageIdees({ searchParams }: { searchParams: Promise<{ statut?: string; jour?: string }> }) {
  await exigerProfil();
  const p = await searchParams;
  const statut = ONGLETS.some((o) => o.id === p.statut) ? p.statut! : "proposee";
  const supabase = await createClient();

  // Les jours qui ont des idées (les plus récents d'abord) : on affiche le dernier par défaut.
  const { data: jours } = await supabase.from("idees_ia").select("jour").order("jour", { ascending: false }).limit(60);
  const listeJours = [...new Set((jours ?? []).map((j) => j.jour as string))].slice(0, 5);
  const jour = p.jour && listeJours.includes(p.jour) ? p.jour : listeJours[0];
  const aujourdhui = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());

  const { data } = jour ? await supabase.from("idees_ia").select("*").eq("jour", jour).eq("statut", statut).order("urgence").order("created_at") : { data: [] };
  const idees = (data ?? []) as unknown as Idee[];
  const libelleJour = (j: string) => (j === aujourdhui ? "Aujourd'hui" : new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${j}T12:00:00Z`)));

  return (
    <>
      <PageTitre titre="Idées du jour" action={<BoutonResultat action={nouvellesIdees} attente="L'IA réfléchit…"><span className="inline-flex items-center gap-2"><Sparkles size={18} strokeWidth={2.4} aria-hidden />Nouvelles idées</span></BoutonResultat>}>
        Chaque matin, des idées de sujets d&apos;après les tendances et ce qui marche chez toi.
      </PageTitre>

      {!iaConfiguree() ? (
        <div className="bg-jaune-signal rounded-carte mb-6 px-5 py-4">
          <p className="corps-fort">L&apos;IA n&apos;est pas branchée : les idées sont simples (les actus les plus reprises).</p>
          <p className="secondaire mt-1">Avec une clé gratuite, elles sont bien plus riches : voir « IA gratuite » dans le README.</p>
        </div>
      ) : null}

      {listeJours.length > 1 ? (
        <nav aria-label="Jour" className="onglets mb-4">
          {listeJours.map((j) => <Link key={j} href={`/idees?jour=${j}&statut=${statut}`} className="onglet capitalize" aria-current={j === jour ? "page" : undefined}>{libelleJour(j)}</Link>)}
        </nav>
      ) : null}
      <nav aria-label="Statut" className="onglets mb-6">
        {ONGLETS.map((o) => <Link key={o.id} href={`/idees?${jour ? `jour=${jour}&` : ""}statut=${o.id}`} className="onglet" aria-current={statut === o.id ? "page" : undefined}>{o.nom}</Link>)}
      </nav>

      {!jour ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie>
          <p className="corps discret mt-2">Les premières idées arrivent demain matin, ou tout de suite avec « Nouvelles idées » (après avoir cliqué sur « Actualiser » dans Actus du jour).</p></div>
      ) : idees.length === 0 ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie></div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {idees.map((i, k) => (
            <CarteRapide key={i.id} className="carte flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <StickerFormat format={i.format} hauteur={28} rang={k} />
                {i.urgence === "aujourdhui" ? <span className="pastille pastille-jaune">À faire aujourd&apos;hui</span> : <span className="pastille">Cette semaine</span>}
                <span className="secondaire discret ml-auto">{i.methode === "ia" ? "Proposé par l'IA" : "Idée simple"}</span>
              </div>
              <h2 className="titre-carte">{i.titre}</h2>
              {i.angle ? <p className="corps">{i.angle}</p> : null}
              {i.pourquoi ? <p className="corps"><span className="surligne">Pourquoi maintenant</span> {i.pourquoi}</p> : null}
              {i.sources.length > 0 ? (
                <ul className="source flex flex-col gap-1">
                  {i.sources.map((s) => (
                    <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-bleu-direct inline-flex items-center gap-1 underline">Source : {s.titre} <ExternalLink size={12} strokeWidth={2.4} aria-hidden /></a></li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                {i.statut === "proposee" ? (
                  <>
                    <form action={retenirIdee} data-sortant><input type="hidden" name="id" value={i.id} />
                      <Bouton className="btn-primaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Retenir</Bouton></form>
                    <form action={ecarterIdee} data-sortant><input type="hidden" name="id" value={i.id} />
                      <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><X size={16} strokeWidth={2.4} aria-hidden />Pas pour nous</Bouton></form>
                  </>
                ) : null}
                {i.statut === "retenue" && i.sujet_id ? <Link href={`/sujets/${i.sujet_id}`} className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Voir le sujet</Link> : null}
                {i.statut === "ecartee" ? (
                  <form action={remettreIdee} data-sortant><input type="hidden" name="id" value={i.id} />
                    <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Undo2 size={16} strokeWidth={2.4} aria-hidden />Remettre</Bouton></form>
                ) : null}
              </div>
            </CarteRapide>
          ))}
        </ul>
      )}
    </>
  );
}
