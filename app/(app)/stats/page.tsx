import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { GraphiqueLignes, type Serie } from "@/components/GraphiqueLignes";
import { PageTitre } from "@/components/PageTitre";
import { Point } from "@/components/Point";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { FORMATS, PLATEFORMES, formatPar, plateformePar } from "@/lib/constantes";
import { aujourdhuiParis, libelle, lundiDe } from "@/lib/dates";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { enregistrerStats, supprimerStats } from "./actions";

export const metadata: Metadata = { title: "Stats" };

type Ligne = { id: string; semaine: string; plateforme: string; format: string | null; vues: number; abonnes: number; engagement: number };
const METRIQUES = [{ id: "vues", nom: "Vues" }, { id: "abonnes", nom: "Abonnés" }, { id: "engagement", nom: "Engagement" }] as const;
type Metrique = (typeof METRIQUES)[number]["id"];

export default async function PageStats({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await exigerProfil();
  const { m } = await searchParams;
  const metrique: Metrique = METRIQUES.some((x) => x.id === m) ? (m as Metrique) : "vues";
  const supabase = await createClient();
  const { data } = await supabase.from("stats_hebdo").select("id, semaine, plateforme, format, vues, abonnes, engagement").order("semaine", { ascending: false }).limit(600);
  const lignes = (data ?? []) as Ligne[];

  // Pour une semaine + plateforme : la ligne « tous formats » si elle existe, sinon la somme des formats.
  const cle = (l: Ligne) => `${l.semaine}|${l.plateforme}`;
  const groupes = new Map<string, Ligne[]>();
  for (const l of lignes) groupes.set(cle(l), [...(groupes.get(cle(l)) ?? []), l]);
  const valeur = new Map<string, number>();
  for (const [k, ls] of groupes) {
    const global = ls.find((l) => l.format === null);
    valeur.set(k, global ? global[metrique] : ls.reduce((t, l) => t + Number(l[metrique]), 0));
  }
  const semaines = [...new Set(lignes.map((l) => l.semaine))].sort().slice(-12);
  const series: Serie[] = PLATEFORMES.map((p) => ({
    nom: p.nom,
    points: semaines.filter((s) => valeur.has(`${s}|${p.id}`)).map((s) => ({ x: s, y: valeur.get(`${s}|${p.id}`)! })),
  })).filter((s) => s.points.length > 0);
  const etiquettes = semaines.map((s) => libelle(s, { day: "numeric", month: "short" }));
  const seriesAffichees = series.map((s) => ({ ...s, points: s.points.map((p) => ({ x: etiquettes[semaines.indexOf(p.x)], y: p.y })) }));

  // Chiffres clés : la dernière semaine saisie, toutes plateformes.
  const derniere = semaines[semaines.length - 1];
  const totalDe = (sem: string | undefined) => (sem ? PLATEFORMES.reduce((t, p) => t + (valeur.get(`${sem}|${p.id}`) ?? 0), 0) : 0);
  const precedente = semaines[semaines.length - 2];
  const evolution = precedente && totalDe(precedente) > 0 ? Math.round(((totalDe(derniere) - totalDe(precedente)) / totalDe(precedente)) * 100) : null;

  // Par format : les 4 dernières semaines saisies (lignes avec format).
  const quatre = new Set(semaines.slice(-4));
  const parFormat = FORMATS.map((f) => ({
    f, vues: lignes.filter((l) => l.format === f.id && quatre.has(l.semaine)).reduce((t, l) => t + Number(l.vues), 0),
    engagement: lignes.filter((l) => l.format === f.id && quatre.has(l.semaine)).reduce((t, l) => t + Number(l.engagement), 0),
  })).filter((x) => x.vues > 0 || x.engagement > 0);

  return (
    <>
      <PageTitre bandeau="On compte" titre="Stats">
        Une saisie à la main par semaine, par plateforme et par format. Les courbes se dessinent toutes seules.
      </PageTitre>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Fenetre bouton="Saisir la semaine" titre="Les chiffres de la semaine" large>
          <FormulaireAction action={enregistrerStats} envoyer="Enregistrer">
            <p className="secondaire discret">Le même jour, la même plateforme et le même format : on met à jour la ligne au lieu d&apos;en ajouter une.</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className="etiquette" htmlFor="semaine">Un jour de la semaine</label><input id="semaine" name="semaine" type="date" required defaultValue={lundiDe(aujourdhuiParis())} className="champ" /></div>
              <div><label className="etiquette" htmlFor="plateforme">Plateforme</label>
                <select id="plateforme" name="plateforme" className="champ">{PLATEFORMES.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="format">Format</label>
                <select id="format" name="format" className="champ"><option value="">Tous formats</option>{FORMATS.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="vues">Vues</label><input id="vues" name="vues" type="number" min={0} className="champ" /></div>
              <div><label className="etiquette" htmlFor="abonnes">Abonnés (total)</label><input id="abonnes" name="abonnes" type="number" min={0} className="champ" /></div>
              <div><label className="etiquette" htmlFor="engagement">Engagement (likes + commentaires + partages)</label><input id="engagement" name="engagement" type="number" min={0} className="champ" /></div>
            </div>
          </FormulaireAction>
        </Fenetre>
        {METRIQUES.map((x) => <Link key={x.id} href={`/stats?m=${x.id}`} className={`pastille !min-h-9 !px-4 !text-[14px] ${metrique === x.id ? "pastille-encre" : ""}`}>{x.nom}</Link>)}
      </div>

      {lignes.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie>
        <p className="secondaire discret mt-2">Saisis ta première semaine pour voir les courbes.</p></div> : (
        <>
          <section className="mb-6 flex flex-wrap items-start justify-around gap-6" aria-label="Chiffres clés">
            <Point valeur={new Intl.NumberFormat("fr-FR", { notation: "compact" }).format(totalDe(derniere))} libelle={`${METRIQUES.find((x) => x.id === metrique)!.nom} la semaine du ${libelle(derniere, { day: "numeric", month: "short" })}`} taille={120} />
            {evolution !== null ? <Point valeur={`${evolution > 0 ? "+" : ""}${evolution}%`} libelle="par rapport à la semaine d'avant" taille={120} /> : null}
          </section>
          <GraphiqueLignes titre={`${METRIQUES.find((x) => x.id === metrique)!.nom} par semaine`} series={seriesAffichees} libelles={etiquettes} />

          {parFormat.length > 0 ? (
            <section className="mt-8" aria-labelledby="t-fmt">
              <h2 id="t-fmt" className="titre-section mb-3">Par format · 4 dernières semaines</h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {parFormat.map((x) => (
                  <li key={x.f.id} className="carte carte-blanche flex items-center justify-between gap-3 !p-4">
                    <span className="corps-fort">{x.f.nom}</span>
                    <span className="secondaire">{new Intl.NumberFormat("fr-FR").format(x.vues)} vues · {new Intl.NumberFormat("fr-FR").format(x.engagement)} interactions</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-8" aria-labelledby="t-hist">
            <h2 id="t-hist" className="titre-section mb-3">Les saisies</h2>
            <div className="carte carte-blanche overflow-x-auto !p-0">
              <table className="w-full min-w-[560px] text-left">
                <thead><tr className="border-encre border-b-2">{["Semaine", "Plateforme", "Format", "Vues", "Abonnés", "Engagement", ""].map((h) => <th key={h} className="bandeau px-4 py-3">{h}</th>)}</tr></thead>
                <tbody>
                  {lignes.slice(0, 40).map((l) => (
                    <tr key={l.id} className="border-trait-papier border-b-2 last:border-0">
                      <td className="corps px-4 py-2">{libelle(l.semaine, { day: "numeric", month: "short" })}</td>
                      <td className="corps px-4 py-2">{plateformePar(l.plateforme)?.nom}</td>
                      <td className="corps px-4 py-2">{formatPar(l.format)?.nom ?? "Tous"}</td>
                      <td className="corps px-4 py-2">{new Intl.NumberFormat("fr-FR").format(l.vues)}</td>
                      <td className="corps px-4 py-2">{new Intl.NumberFormat("fr-FR").format(l.abonnes)}</td>
                      <td className="corps px-4 py-2">{new Intl.NumberFormat("fr-FR").format(l.engagement)}</td>
                      <td className="px-4 py-2"><form action={supprimerStats}><input type="hidden" name="id" value={l.id} /><button className="btn-secondaire !min-h-8 !px-3 !text-[13px]">Retirer</button></form></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
