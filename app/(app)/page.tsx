import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { Point } from "@/components/Point";
import { StickerFormat } from "@/components/StickerFormat";
import { formaterDate, formaterDateHeure, plateformePar } from "@/lib/constantes";
import { aujourdhuiParis, ajouterJours, lundiDe } from "@/lib/dates";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function TableauDeBord() {
  const profil = await exigerProfil();
  const prenom = profil.nom?.trim().split(/\s+/)[0] || null;
  const supabase = await createClient();
  const lundi = lundiDe(aujourdhuiParis());
  const dimanche = ajouterJours(lundi, 6);

  const [chaudes, semaine, bloques, agenda, nbEnCours, nbNouvelles] = await Promise.all([
    supabase.from("depeches").select("id, titre, score, nb_sources, format_suggere, publiee_le, sources_flux(nom)")
      .eq("statut", "nouvelle").gte("publiee_le", new Date(Date.now() - 48 * 3_600_000).toISOString())
      .order("score", { ascending: false }).limit(5),
    supabase.from("publications").select("id, plateforme, publie_le, sujet:sujets(id, titre, format)")
      .gte("publie_le", `${ajouterJours(lundi, -1)}T00:00:00Z`).lte("publie_le", `${ajouterJours(dimanche, 2)}T00:00:00Z`).order("publie_le"),
    supabase.from("sujets").select("id, titre, statut, bloque, motif_blocage").eq("bloque", true).limit(8),
    supabase.from("agenda").select("id, titre, type, date_debut").gte("date_debut", new Date().toISOString()).order("date_debut").limit(5),
    supabase.from("sujets").select("id", { count: "exact", head: true }).neq("statut", "publie"),
    supabase.from("depeches").select("id", { count: "exact", head: true }).eq("statut", "nouvelle"),
  ]);
  const jourParisDe = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date(iso));
  const pubs = ((semaine.data ?? []) as unknown as { id: string; plateforme: string; publie_le: string; sujet: { id: string; titre: string; format: string | null } | null }[])
    .filter((x) => { const j = jourParisDe(x.publie_le); return j >= lundi && j <= dimanche; });
  const depeches = (chaudes.data ?? []) as unknown as { id: string; titre: string; score: number; nb_sources: number; format_suggere: string | null; publiee_le: string | null; sources_flux: { nom: string } | null }[];
  const bloquesListe = bloques.data ?? [];

  return (
    <>
      <PageTitre bandeau="Compte rendu (pas très) intégral" titre={prenom ? `Salut ${prenom}.` : "Salut."}>
        Voilà où en est le média aujourd&apos;hui.
      </PageTitre>

      <section className="mb-8 flex flex-wrap items-start justify-around gap-6" aria-label="Chiffres clés">
        <Point valeur={nbNouvelles.count ?? 0} libelle="dépêches à trier" />
        <Point valeur={nbEnCours.count ?? 0} libelle="sujets en cours" />
        <Point valeur={pubs.length} libelle="publications cette semaine" />
        <Point valeur={bloquesListe.length} libelle="contenus bloqués" />
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="carte carte-blanche" aria-labelledby="d1">
          <h2 id="d1" className="titre-carte mb-1">Dépêches les plus chaudes</h2>
          <p className="secondaire discret mb-4">Les dernières 48 heures, par score.</p>
          {depeches.length === 0 ? <Didascalie>{DIDASCALIES.aucuneDepeche}</Didascalie> : (
            <ul className="flex flex-col gap-3">
              {depeches.map((d, i) => (
                <li key={d.id} className="border-trait-papier flex items-start gap-3 border-b-2 pb-3 last:border-0">
                  <span className="bg-jaune-signal font-display flex size-10 shrink-0 items-center justify-center rounded-pastille">{Math.round(d.score)}</span>
                  <div className="min-w-0">
                    <p className="corps-fort">{d.titre}</p>
                    <p className="source flex flex-wrap items-center gap-2">{d.sources_flux?.nom}{d.nb_sources > 1 ? ` · ${d.nb_sources} sources` : ""}
                      <StickerFormat format={d.format_suggere} hauteur={24} rang={i} /></p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4"><Link href="/flux" className="corps-fort text-bleu-direct underline underline-offset-4">Ouvrir le flux</Link></p>
        </section>

        <section className="carte carte-blanche" aria-labelledby="d2">
          <h2 id="d2" className="titre-carte mb-1">Publications de la semaine</h2>
          <p className="secondaire discret mb-4">Du {formaterDate(`${lundi}T12:00:00Z`, { day: "numeric", month: "short" })} au {formaterDate(`${dimanche}T12:00:00Z`, { day: "numeric", month: "short" })}.</p>
          {pubs.length === 0 ? <Didascalie>{DIDASCALIES.vide}</Didascalie> : (
            <ul className="flex flex-col gap-3">
              {pubs.map((x) => (
                <li key={x.id} className="border-trait-papier border-b-2 pb-3 last:border-0">
                  <Link href={x.sujet ? `/sujets/${x.sujet.id}` : "/calendrier"} className="no-underline">
                    <p className="source">{plateformePar(x.plateforme)?.nom} · {formaterDateHeure(x.publie_le)}</p>
                    <p className="corps-fort">{x.sujet?.titre ?? "Sujet supprimé"}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4"><Link href="/calendrier" className="corps-fort text-bleu-direct underline underline-offset-4">Ouvrir le calendrier</Link></p>
        </section>

        <section className="carte carte-blanche" aria-labelledby="d3">
          <h2 id="d3" className="titre-carte mb-1">Contenus bloqués</h2>
          <p className="secondaire discret mb-4">Ceux qui coincent dans le pipeline.</p>
          {bloquesListe.length === 0 ? <Didascalie>{DIDASCALIES.vide}</Didascalie> : (
            <ul className="flex flex-col gap-3">
              {bloquesListe.map((b) => (
                <li key={b.id} className="border-trait-papier border-b-2 pb-3 last:border-0">
                  <Link href={`/sujets/${b.id}`} className="no-underline">
                    <p className="corps-fort">{b.titre}</p>
                    <p className="secondaire discret flex items-center gap-2"><PastilleStatut statut={b.statut} bloque />{b.motif_blocage}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="carte carte-blanche" aria-labelledby="d4">
          <h2 id="d4" className="titre-carte mb-1">Prochaines dates politiques</h2>
          <p className="secondaire discret mb-4">Votes, débats, élections, échéances.</p>
          {(agenda.data ?? []).length === 0 ? <Didascalie>{DIDASCALIES.vide}</Didascalie> : (
            <ul className="flex flex-col gap-3">
              {(agenda.data ?? []).map((e) => (
                <li key={e.id} className="border-trait-papier border-b-2 pb-3 last:border-0">
                  <p className="source">{formaterDateHeure(e.date_debut)}</p>
                  <p className="corps-fort">{e.titre}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4"><Link href="/agenda" className="corps-fort text-bleu-direct underline underline-offset-4">Ouvrir l&apos;agenda</Link></p>
        </section>
      </div>
    </>
  );
}
