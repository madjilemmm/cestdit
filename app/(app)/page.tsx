import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Lightbulb, Rss } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { StickerFormat } from "@/components/StickerFormat";
import { bandeDe, calculerCap, noteRetenue } from "@/lib/ia/cap";
import { lireParametres } from "@/lib/parametres";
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

  const jourDesIdees = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
  const [chaudes, semaine, bloques, agenda, nbEnCours, nbNouvelles, analyses, reglages, idees] = await Promise.all([
    supabase.from("depeches").select("id, titre, score, nb_sources, format_suggere, publiee_le, sources_flux(nom)")
      .eq("statut", "nouvelle").gte("publiee_le", new Date(Date.now() - 48 * 3_600_000).toISOString())
      .order("score", { ascending: false }).limit(5),
    supabase.from("publications").select("id, plateforme, publie_le, sujet:sujets(id, titre, format)")
      .gte("publie_le", `${ajouterJours(lundi, -1)}T00:00:00Z`).lte("publie_le", `${ajouterJours(dimanche, 2)}T00:00:00Z`).order("publie_le"),
    supabase.from("sujets").select("id, titre, statut, bloque, motif_blocage").eq("bloque", true).limit(8),
    supabase.from("agenda").select("id, titre, type, date_debut").gte("date_debut", new Date().toISOString()).order("date_debut").limit(5),
    supabase.from("sujets").select("id", { count: "exact", head: true }).neq("statut", "publie"),
    supabase.from("depeches").select("id", { count: "exact", head: true }).eq("statut", "nouvelle"),
    supabase.from("analyses_pluralisme").select("score, score_manuel, sujet:sujets(modifie_le)").order("analyse_le", { ascending: false }).limit(80),
    lireParametres(supabase),
    supabase.from("idees_ia").select("id, titre, format, urgence").eq("jour", jourDesIdees).eq("statut", "proposee").order("urgence").limit(4),
  ]);
  const ideesDuJour = (idees.data ?? []) as { id: string; titre: string; format: string | null; urgence: string }[];
  const depuisCap = Date.now() - reglages.pluralisme_jours * 86_400_000;
  const notes = ((analyses.data ?? []) as unknown as { score: number; score_manuel: number | null; sujet: { modifie_le: string } | null }[])
    .filter((a) => a.sujet && new Date(a.sujet.modifie_le).getTime() >= depuisCap);
  const cap = calculerCap(notes, reglages.pluralisme_ecart);
  const positionCap = Math.max(0, Math.min(100, ((cap.moyenne + 2) / 4) * 100));
  const jourParisDe = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date(iso));
  const pubs = ((semaine.data ?? []) as unknown as { id: string; plateforme: string; publie_le: string; sujet: { id: string; titre: string; format: string | null } | null }[])
    .filter((x) => { const j = jourParisDe(x.publie_le); return j >= lundi && j <= dimanche; });
  const depeches = (chaudes.data ?? []) as unknown as { id: string; titre: string; score: number; nb_sources: number; format_suggere: string | null; publiee_le: string | null; sources_flux: { nom: string } | null }[];
  const bloquesListe = bloques.data ?? [];

  return (
    <>
      <PageTitre titre={prenom ? `Salut ${prenom}.` : "Salut."}>
        Qu&apos;est-ce qu&apos;on fait aujourd&apos;hui ?
      </PageTitre>

      <section className="mb-10 grid gap-4 md:grid-cols-3" aria-label="Actions rapides">
        <Link href="/flux" className="carte flex items-center gap-4 no-underline">
          <span className="bg-jaune-signal flex size-12 shrink-0 items-center justify-center rounded-pastille"><Rss size={22} strokeWidth={2.4} aria-hidden /></span>
          <span><span className="titre-carte block">Trier les actus</span><span className="secondaire discret">{nbNouvelles.count ?? 0} dépêche{(nbNouvelles.count ?? 0) > 1 ? "s" : ""} à regarder</span></span>
        </Link>
        <Link href="/sujets" className="carte flex items-center gap-4 no-underline">
          <span className="bg-jaune-signal flex size-12 shrink-0 items-center justify-center rounded-pastille"><Lightbulb size={22} strokeWidth={2.4} aria-hidden /></span>
          <span><span className="titre-carte block">Mes sujets</span><span className="secondaire discret">{nbEnCours.count ?? 0} en cours</span></span>
        </Link>
        <Link href="/calendrier" className="carte flex items-center gap-4 no-underline">
          <span className="bg-jaune-signal flex size-12 shrink-0 items-center justify-center rounded-pastille"><CalendarDays size={22} strokeWidth={2.4} aria-hidden /></span>
          <span><span className="titre-carte block">La semaine</span><span className="secondaire discret">{pubs.length} publication{pubs.length > 1 ? "s" : ""} prévue{pubs.length > 1 ? "s" : ""}</span></span>
        </Link>
      </section>

      <section className="carte mb-5" aria-labelledby="d-idees">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="d-idees" className="titre-carte">Idées du jour</h2>
          <Link href="/idees" className="corps-fort text-bleu-direct underline underline-offset-4">Voir toutes les idées</Link>
        </div>
        {ideesDuJour.length === 0 ? (
          <Didascalie>{DIDASCALIES.vide}</Didascalie>
        ) : (
          <ul className="flex flex-col gap-2">
            {ideesDuJour.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3">
                <StickerFormat format={i.format} hauteur={24} />
                <Link href="/idees" className="corps-fort min-w-0 flex-1 no-underline hover:underline">{i.titre}</Link>
                {i.urgence === "aujourdhui" ? <span className="pastille pastille-jaune">Aujourd&apos;hui</span> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link href="/pluralisme" className="carte mb-5 flex flex-col gap-4 no-underline sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="bandeau mb-1">Pluralisme · le cap</p>
          <p className="titre-carte">{cap.phrase}</p>
          <p className="secondaire discret">{cap.n > 0 ? `${cap.n} sujet${cap.n > 1 ? "s" : ""} analysé${cap.n > 1 ? "s" : ""} · ${bandeDe(cap.moyenne).nom}` : "L'analyse démarre dès les premiers sujets traités."}</p>
        </div>
        <div className="relative h-3 w-full sm:w-72" aria-hidden>
          <div className="bg-trait-papier absolute inset-0 rounded-pastille" />
          {cap.n > 0 ? <div className="bg-jaune-signal border-encre absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-pastille border-2" style={{ left: `${positionCap}%` }} /> : null}
        </div>
      </Link>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="carte" aria-labelledby="d1">
          <h2 id="d1" className="titre-carte mb-1">Les actus les plus chaudes</h2>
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

        <section className="carte" aria-labelledby="d2">
          <h2 id="d2" className="titre-carte mb-1">Publications de la semaine</h2>
          <p className="secondaire discret mb-4">Du {formaterDate(`${lundi}T12:00:00Z`, { day: "numeric", month: "short" })} au {formaterDate(`${dimanche}T12:00:00Z`, { day: "numeric", month: "short" }).replace(/\.$/, "")}</p>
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

        <section className="carte" aria-labelledby="d3">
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

        <section className="carte" aria-labelledby="d4">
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
