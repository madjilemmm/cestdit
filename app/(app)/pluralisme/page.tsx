import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { BANDES, bandeDe, calculerCap, noteRetenue } from "@/lib/ia/cap";
import { iaConfiguree } from "@/lib/ia/client";
import { lireParametres } from "@/lib/parametres";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { relancerAnalyse } from "./actions";
import { BoutonAnalyser } from "./BoutonAnalyser";
import { Citations } from "./Citations";
import { CorrectionNote } from "./CorrectionNote";
import { Bouton } from "@/components/ui/Bouton";

export const metadata: Metadata = { title: "Pluralisme" };
export const maxDuration = 60;

type Analyse = {
  sujet_id: string; score: number; score_manuel: number | null; explication: string; pistes: string | null;
  methode: "ia" | "regles"; confiance: string | null; analyse_le: string;
  sujet: { id: string; titre: string; statut: string; bloque: boolean; modifie_le: string } | null;
};

const nombre = new Intl.NumberFormat("fr-FR", { signDisplay: "exceptZero", maximumFractionDigits: 1 });

export default async function PagePluralisme() {
  await exigerProfil();
  const supabase = await createClient();
  const reglages = await lireParametres(supabase);
  const depuis = Date.now() - reglages.pluralisme_jours * 86_400_000;

  const [{ data }, { data: recents }] = await Promise.all([
    supabase.from("analyses_pluralisme")
      .select("sujet_id, score, score_manuel, explication, pistes, methode, confiance, analyse_le, sujet:sujets(id, titre, statut, bloque, modifie_le)")
      .order("analyse_le", { ascending: false }).limit(150),
    supabase.from("sujets").select("id, titre, statut, bloque").neq("statut", "idee").order("modifie_le", { ascending: false }).limit(60),
  ]);
  const analyses = ((data ?? []) as unknown as Analyse[]).filter((a) => a.sujet && new Date(a.sujet.modifie_le).getTime() >= depuis);
  const dejaNotes = new Set(((data ?? []) as unknown as Analyse[]).map((a) => a.sujet_id));
  const enAttente = (recents ?? []).filter((s) => !dejaNotes.has(s.id as string)).slice(0, 8);

  const cap = calculerCap(analyses, reglages.pluralisme_ecart);
  const dernieres = analyses.slice(0, 5);
  const capRecent = calculerCap(dernieres, reglages.pluralisme_ecart);
  const position = Math.max(0, Math.min(100, ((cap.moyenne + 2) / 4) * 100));
  const zoneGauche = ((-reglages.pluralisme_ecart + 2) / 4) * 100;
  const zoneLargeur = ((2 * reglages.pluralisme_ecart) / 4) * 100;
  const maxBande = Math.max(1, ...Object.values(cap.repartition));

  // Les pistes des contenus qui tirent dans le sens du déséquilibre.
  const pistes = cap.tendance === "centre" ? [] : analyses
    .filter((a) => a.pistes && Math.sign(noteRetenue(a)) === (cap.tendance === "gauche" ? -1 : 1))
    .sort((a, b) => Math.abs(noteRetenue(b)) - Math.abs(noteRetenue(a))).slice(0, 3);

  return (
    <>
      <PageTitre titre="Pluralisme" action={<BoutonAnalyser />}>
        Chaque sujet traité est lu automatiquement. Tu vois où tu penches et comment recentrer.
      </PageTitre>

      {!iaConfiguree() ? (
        <div className="bg-jaune-signal rounded-carte mb-6 px-5 py-4">
          <p className="corps-fort">L&apos;IA n&apos;est pas encore branchée : l&apos;analyse se base seulement sur les partis cités.</p>
          <p className="secondaire mt-1">Une clé gratuite suffit : suis l&apos;étape « IA gratuite » du README.</p>
        </div>
      ) : null}

      <section className="bg-encre text-papier rounded-carte mb-8 p-6 sm:p-8" aria-labelledby="t-cap">
        <p className="bandeau text-gris-note mb-3">Le cap · {reglages.pluralisme_jours} derniers jours</p>
        <h2 id="t-cap" className="titre-section mb-2">{cap.phrase}</h2>
        <p className="corps text-papier mb-6 max-w-2xl">{cap.conseil}</p>

        <div className="mb-2 relative h-4" role="img" aria-label={`Orientation moyenne : ${nombre.format(cap.moyenne)} sur une échelle de -2 à +2`}>
          <div className="bg-encre-douce absolute inset-0 rounded-pastille" />
          <div className="bg-gris-note absolute inset-y-0 rounded-pastille opacity-60" style={{ left: `${zoneGauche}%`, width: `${zoneLargeur}%` }} />
          {cap.n > 0 ? (
            <div className="bg-jaune-signal border-papier absolute top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 rounded-pastille border-4 transition-[left] duration-500" style={{ left: `${position}%` }} />
          ) : null}
        </div>
        <div className="secondaire text-gris-note relative mb-6 flex justify-between font-bold" aria-hidden>
          {BANDES.map((b) => <span key={b.id}>{b.court}</span>)}
        </div>

        {cap.n === 0 ? <p className="didascalie">{DIDASCALIES.vide}</p> : (
          <>
            <p className="corps-fort mb-4">
              {cap.n} sujet{cap.n > 1 ? "s" : ""} analysé{cap.n > 1 ? "s" : ""} · moyenne {nombre.format(cap.moyenne)} ({cap.bande.nom})
              {dernieres.length >= 3 && capRecent.tendance !== cap.tendance ? ` · tes ${dernieres.length} derniers : ${capRecent.tendance === "centre" ? "centrés" : `vers la ${capRecent.tendance}`}` : ""}
            </p>
            <ul className="flex flex-col gap-2">
              {BANDES.map((b) => (
                <li key={b.id} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3">
                  <span className="secondaire text-papier font-bold">{b.nom}</span>
                  <span className="flex flex-wrap gap-1.5" role="img" aria-label={`${cap.repartition[b.id]} sujets`}>
                    {Array.from({ length: Math.min(cap.repartition[b.id], 30) }).map((_, i) => <span key={i} className="bg-jaune-signal inline-block size-3.5 rounded-pastille" />)}
                    {cap.repartition[b.id] === 0 ? <span className="bg-encre-douce inline-block size-3.5 rounded-pastille" /> : null}
                  </span>
                  <span className="secondaire text-gris-note text-right" style={{ opacity: cap.repartition[b.id] / maxBande > 0 ? 1 : 0.6 }}>{cap.repartition[b.id]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {pistes.length > 0 ? (
        <section className="carte mb-8" aria-labelledby="t-pistes">
          <h2 id="t-pistes" className="titre-carte mb-3">Pour recentrer</h2>
          <ul className="flex flex-col gap-3">
            {pistes.map((a) => (
              <li key={a.sujet_id} className="corps"><Link href={`/sujets/${a.sujet_id}`} className="corps-fort underline underline-offset-4">{a.sujet!.titre}</Link><br />{a.pistes}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mb-8" aria-labelledby="t-liste">
        <h2 id="t-liste" className="titre-section mb-3">Sujet par sujet</h2>
        {analyses.length === 0 ? (
          <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie>
            <p className="corps discret mt-2">Les sujets sont analysés dès qu&apos;ils passent de l&apos;idée à la recherche, au script… Clique sur « Analyser maintenant » pour lancer.</p></div>
        ) : (
          <ul className="flex flex-col gap-3">
            {analyses.map((a) => {
              const note = noteRetenue(a);
              return (
                <li key={a.sujet_id} className="carte flex flex-col gap-3 !p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={`/sujets/${a.sujet_id}`} className="titre-carte min-w-48 flex-1 no-underline hover:underline">{a.sujet!.titre}</Link>
                    <PastilleStatut statut={a.sujet!.statut} bloque={a.sujet!.bloque} />
                    <span className="pastille pastille-encre">{bandeDe(note).nom} · {nombre.format(note)}</span>
                  </div>
                  <p className="corps">{a.explication}</p>
                  {a.pistes ? <p className="corps discret">Pour rééquilibrer : {a.pistes}</p> : null}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="secondaire discret">
                      {a.methode === "ia" ? "Analysé par l'IA" : "Analyse simple (partis cités)"}
                      {a.confiance ? ` · confiance ${a.confiance}` : ""}{a.score_manuel !== null ? " · corrigé par l'équipe" : ""}
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      <CorrectionNote id={a.sujet_id} valeur={a.score_manuel} />
                      <form action={relancerAnalyse}><input type="hidden" name="id" value={a.sujet_id} />
                        <Bouton className="btn-secondaire !min-h-11 !px-4 !text-[14px] lg:!min-h-9">Relancer</Bouton></form>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {enAttente.length > 0 ? (
          <p className="secondaire discret mt-4">En attente d&apos;analyse : {enAttente.map((s) => s.titre).join(" · ")}</p>
        ) : null}
      </section>

      <details className="carte">
        <summary className="titre-carte cursor-pointer">Voir le détail des partis cités</summary>
        <div className="mt-6"><Citations /></div>
      </details>
    </>
  );
}
