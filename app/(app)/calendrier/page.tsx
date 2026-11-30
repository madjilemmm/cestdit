import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { FormulairePublication } from "@/components/FormulairePublication";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { CONCEPTS, formaterDate, formatPar, jourParis, plateformePar } from "@/lib/constantes";
import { aujourdhuiParis, ajouterJours, dateValide, dernierDuMois, libelle, lundiDe, moisSuivant, premierDuMois } from "@/lib/dates";
import { lireParametres } from "@/lib/parametres";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Calendrier éditorial" };

type Pub = {
  id: string; plateforme: string; publie_le: string; est_couverture: boolean; effectuee: boolean;
  sujet: { id: string; titre: string; format: string | null; concept: string | null } | null;
};

export default async function PageCalendrier({ searchParams }: { searchParams: Promise<{ vue?: string; date?: string }> }) {
  await exigerProfil();
  const p = await searchParams;
  const aujourdhui = aujourdhuiParis();
  const vue = p.vue === "semaine" ? "semaine" : "mois";
  const ref = dateValide(p.date) ? p.date : aujourdhui;

  const debut = vue === "mois" ? lundiDe(premierDuMois(ref)) : lundiDe(ref);
  const fin = vue === "mois" ? ajouterJours(lundiDe(dernierDuMois(ref)), 6) : ajouterJours(debut, 6);
  const jours: string[] = [];
  for (let j = debut; j <= fin; j = ajouterJours(j, 1)) jours.push(j);

  const supabase = await createClient();
  const [{ data }, { data: sujets }, reglages] = await Promise.all([
    supabase.from("publications")
      .select("id, plateforme, publie_le, est_couverture, effectuee, sujet:sujets(id, titre, format, concept)")
      .gte("publie_le", `${ajouterJours(debut, -1)}T00:00:00Z`).lte("publie_le", `${ajouterJours(fin, 2)}T00:00:00Z`)
      .order("publie_le"),
    supabase.from("sujets").select("id, titre").neq("statut", "publie").order("created_at", { ascending: false }).limit(300),
    lireParametres(supabase),
  ]);
  const pubs = ((data ?? []) as unknown as Pub[]).filter((x) => { const j = jourParis(x.publie_le); return j >= debut && j <= fin; });

  // Règle de la charte : pas plus de N couvertures du même concept d'affilée (par plateforme).
  const max = reglages.calendrier_max_meme_concept;
  const alertes: string[] = [];
  for (const pf of ["instagram", "tiktok", "youtube"]) {
    const couvertures = pubs.filter((x) => x.plateforme === pf && x.est_couverture && x.sujet?.concept);
    let serie: Pub[] = [];
    const finSerie = () => {
      if (serie.length > max) {
        const c = CONCEPTS.find((k) => k.id === serie[0].sujet!.concept);
        alertes.push(`${plateformePar(pf)?.nom} : ${serie.length} couvertures d'affilée en « ${c?.id} · ${c?.nom} » (du ${formaterDate(serie[0].publie_le, { day: "numeric", month: "short" })} au ${formaterDate(serie[serie.length - 1].publie_le, { day: "numeric", month: "short" })}). Change de concept.`);
      }
    };
    for (const x of couvertures) {
      if (serie.length && serie[0].sujet!.concept !== x.sujet!.concept) { finSerie(); serie = []; }
      serie.push(x);
    }
    finSerie();
  }

  const pas = vue === "mois" ? (n: number) => moisSuivant(ref, n) : (n: number) => ajouterJours(ref, 7 * n);
  const lien = (d: string, v = vue) => `/calendrier?vue=${v}&date=${d}`;
  const titrePeriode = vue === "mois" ? libelle(ref, { month: "long", year: "numeric" }) : `Semaine du ${libelle(debut, { day: "numeric", month: "long" })}`;

  return (
    <>
      <PageTitre bandeau="Qui publie quoi, où, quand" titre="Calendrier éditorial">
        Les publications par plateforme, avec leur format et leur concept graphique. L&apos;alerte te prévient si le même concept revient trop de fois d&apos;affilée.
      </PageTitre>

      {alertes.length > 0 ? (
        <div role="alert" className="bg-orange-tampon text-encre rounded-carte mb-6 flex flex-col gap-1 px-5 py-4">
          <p className="texte-fort flex items-center gap-2"><TriangleAlert size={20} strokeWidth={2.4} aria-hidden />Trop du même concept d&apos;affilée</p>
          {alertes.map((a) => <p key={a} className="corps-fort">{a}</p>)}
        </div>
      ) : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={lien(pas(-1))} className="btn-secondaire !px-3" aria-label="Période précédente"><ChevronLeft size={18} strokeWidth={2.4} /></Link>
          <Link href={lien(aujourdhui)} className="btn-secondaire">Aujourd&apos;hui</Link>
          <Link href={lien(pas(1))} className="btn-secondaire !px-3" aria-label="Période suivante"><ChevronRight size={18} strokeWidth={2.4} /></Link>
          <h2 className="titre-section ml-2 capitalize">{titrePeriode}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={lien(ref, "mois")} className={`pastille !min-h-9 !px-4 !text-[14px] ${vue === "mois" ? "pastille-encre" : ""}`}>Mois</Link>
          <Link href={lien(ref, "semaine")} className={`pastille !min-h-9 !px-4 !text-[14px] ${vue === "semaine" ? "pastille-encre" : ""}`}>Semaine</Link>
          <Fenetre bouton="Planifier" titre="Planifier une publication">
            <FormulairePublication sujets={sujets ?? []} dateParDefaut={`${ref}T10:00`} />
          </Fenetre>
        </div>
      </div>

      <div className="hidden grid-cols-7 gap-2 lg:grid">
        {["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((j) => <p key={j} className="bandeau px-2">{j}</p>)}
      </div>
      <div className="mt-2 grid grid-cols-1 gap-2 lg:grid-cols-7">
        {jours.map((j) => {
          const duJour = pubs.filter((x) => jourParis(x.publie_le) === j);
          const horsMois = vue === "mois" && j.slice(0, 7) !== ref.slice(0, 7);
          const estAujourdhui = j === aujourdhui;
          return (
            <div key={j}
              className={`rounded-carte border-2 p-2 lg:min-h-32 ${estAujourdhui ? "border-encre bg-blanc" : "border-trait-papier bg-blanc"} ${horsMois ? "opacity-60" : ""} ${duJour.length === 0 ? "max-lg:hidden" : ""}`}>
              <p className="secondaire mb-1 flex items-center gap-1 font-bold">
                {estAujourdhui ? <span className="bg-jaune-signal inline-block size-2.5 rounded-pastille" aria-label="Aujourd'hui" /> : null}
                <span className="lg:hidden capitalize">{libelle(j, { weekday: "long", day: "numeric", month: "long" })}</span>
                <span className="max-lg:hidden">{libelle(j, { day: "numeric" })}</span>
              </p>
              <ul className="flex flex-col gap-1">
                {duJour.map((x) => {
                  const f = formatPar(x.sujet?.format);
                  return (
                    <li key={x.id}>
                      <Link href={x.sujet ? `/sujets/${x.sujet.id}` : "#"} className="border-encre bg-papier flex flex-col gap-1 rounded-champ border-2 p-2 no-underline">
                        <span className="source flex flex-wrap items-center gap-1">
                          {plateformePar(x.plateforme)?.nom} · {formaterDate(x.publie_le, { hour: "2-digit", minute: "2-digit" })}
                          {x.effectuee ? " · publié" : ""}
                        </span>
                        <span className="corps-fort !text-[14px] leading-tight">{x.sujet?.titre ?? "Sujet supprimé"}</span>
                        <span className="flex flex-wrap gap-1">
                          {f ? <span className="pastille !min-h-5 !px-2 !text-[12px]">{f.nom}</span> : null}
                          {x.sujet?.concept ? <span className="pastille !min-h-5 !px-2 !text-[12px]">Concept {x.sujet.concept}</span> : null}
                          {!x.est_couverture ? <span className="pastille !min-h-5 !px-2 !text-[12px]">Hors couverture</span> : null}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </>
  );
}
