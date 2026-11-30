import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Eye, EyeOff, Lightbulb, Undo2 } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Point } from "@/components/Point";
import { StickerFormat } from "@/components/StickerFormat";
import { FORMATS, formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { BoutonActualiser } from "./BoutonActualiser";
import { ChoixFormat } from "./ChoixFormat";
import { ignorer, mettreEnVeille, remettreAuFlux, transformer } from "./actions";
import { Bouton } from "@/components/ui/Bouton";
import { BoutonAction } from "@/components/ui/BoutonAction";
import { CarteRapide } from "@/components/ui/CarteRapide";
import { garderArticle } from "../bibliotheque/actions";

export const metadata: Metadata = { title: "Flux d'actualité" };
export const maxDuration = 60;

const ONGLETS = [
  { id: "nouvelle", nom: "Nouvelles" },
  { id: "veille", nom: "En veille" },
  { id: "transformee", nom: "Devenues sujets" },
  { id: "ignoree", nom: "Ignorées" },
] as const;

const PERIODES: Record<string, number> = { "24h": 1, "3j": 3, "7j": 7, "30j": 30 };

type Depeche = {
  id: string; titre: string; resume: string | null; lien: string; image_url: string | null;
  publiee_le: string | null; score: number; nb_sources: number; format_suggere: string | null;
  statut: string; sujet_id: string | null; sources_flux: { nom: string } | null;
};

const nettoyerRecherche = (s: string) => s.replace(/[,()%*\\"]/g, " ").trim();

export default async function PageFlux({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await exigerProfil();
  const p = await searchParams;
  const statut = ONGLETS.some((o) => o.id === p.statut) ? p.statut! : "nouvelle";
  const tri = p.tri === "date" ? "date" : "score";
  const limite = Math.min(Number(p.limite) || 30, 300);
  const recherche = nettoyerRecherche(p.q ?? "");

  const supabase = await createClient();
  const { data: sources } = await supabase.from("sources_flux").select("id, nom").order("nom");
  const { data: reglage } = await supabase.from("parametres").select("valeur").eq("cle", "flux_seuil_chaud").maybeSingle();
  const seuilChaud = Number(reglage?.valeur) || 2;

  let req = supabase
    .from("depeches")
    .select("id, titre, resume, lien, image_url, publiee_le, score, nb_sources, format_suggere, statut, sujet_id, sources_flux(nom)")
    .eq("statut", statut);
  if (p.source) req = req.eq("source_id", p.source);
  if (p.format) req = req.eq("format_suggere", p.format);
  if (p.periode && PERIODES[p.periode]) {
    req = req.gte("publiee_le", new Date(Date.now() - PERIODES[p.periode] * 86_400_000).toISOString());
  }
  if (recherche) req = req.or(`titre.ilike.%${recherche}%,resume.ilike.%${recherche}%`);
  req = tri === "date"
    ? req.order("publiee_le", { ascending: false, nullsFirst: false })
    : req.order("score", { ascending: false }).order("publiee_le", { ascending: false, nullsFirst: false });
  const { data } = await req.limit(limite + 1);
  const depeches = ((data ?? []) as unknown as Depeche[]);
  const encore = depeches.length > limite;
  const liste = depeches.slice(0, limite);

  const lien = (modif: Record<string, string>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...p, ...modif })) if (v) u.set(k, v);
    return `/flux?${u.toString()}`;
  };

  return (
    <>
      <PageTitre titre="Actus du jour" action={<BoutonActualiser />}>
        Les dépêches politiques, les plus utiles en premier.
      </PageTitre>

      <nav aria-label="Statut" className="onglets mb-5">
        {ONGLETS.map((o) => (
          <Link key={o.id} href={lien({ statut: o.id, limite: "" })} className="onglet" aria-current={statut === o.id ? "page" : undefined}>
            {o.nom}
          </Link>
        ))}
      </nav>

      <form method="get" className="mb-6">
        <input type="hidden" name="statut" value={statut} />
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="q">Rechercher</label>
          <input id="q" name="q" defaultValue={p.q ?? ""} placeholder="Rechercher un mot, un nom…" className="champ min-w-60 flex-1" />
          <Bouton type="submit" className="btn-primaire">Rechercher</Bouton>
        </div>
        <details className="mt-3" open={Boolean(p.source || p.format || p.periode || p.tri === "date")}>
          <summary className="corps-fort cursor-pointer">Plus de filtres</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="source" className="etiquette">Média</label>
              <select id="source" name="source" defaultValue={p.source ?? ""} className="champ">
                <option value="">Tous</option>
                {(sources ?? []).map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="format" className="etiquette">Format</label>
              <select id="format" name="format" defaultValue={p.format ?? ""} className="champ">
                <option value="">Tous</option>
                {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="periode" className="etiquette">Quand</label>
              <select id="periode" name="periode" defaultValue={p.periode ?? ""} className="champ">
                <option value="">Tout</option>
                <option value="24h">Dernières 24 h</option>
                <option value="3j">3 jours</option>
                <option value="7j">7 jours</option>
                <option value="30j">30 jours</option>
              </select>
            </div>
            <div>
              <label htmlFor="tri" className="etiquette">Trier par</label>
              <select id="tri" name="tri" defaultValue={tri} className="champ">
                <option value="score">Les plus utiles</option>
                <option value="date">Les plus récentes</option>
              </select>
            </div>
          </div>
          <p className="mt-3"><Link href={lien({ q: "", source: "", format: "", periode: "", tri: "", limite: "" })} className="corps-fort text-bleu-direct underline underline-offset-4">Tout effacer</Link></p>
        </details>
      </form>

      {liste.length === 0 ? (
        <div className="carte">
          <Didascalie>{statut === "nouvelle" ? DIDASCALIES.aucuneDepeche : DIDASCALIES.vide}</Didascalie>
          {statut === "nouvelle" ? <p className="corps discret mt-2">Clique sur « Actualiser » pour aller chercher les dépêches.</p> : null}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {liste.map((d, i) => {
            const chaud = d.nb_sources >= seuilChaud;
            return (
              <CarteRapide key={d.id} className="carte flex items-start gap-3 sm:gap-4">
                <span className="shrink-0"><Point valeur={Math.round(d.score)} libelle="" taille={44} /></span>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-3">
                    <span className="source">{d.sources_flux?.nom ?? "Source inconnue"} · {formaterDate(d.publiee_le, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                    {chaud ? <span className="surligne texte-fort">{d.nb_sources} médias en parlent</span> : null}
                  </div>
                  <h2 className="titre-carte mb-2">
                    <a href={d.lien} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 no-underline hover:underline">
                      {d.titre}<ExternalLink size={14} strokeWidth={2.4} aria-label="Ouvrir l'article" className="mt-1.5 shrink-0" />
                    </a>
                  </h2>
                  {d.resume ? <p className="corps discret mb-3 line-clamp-2">{d.resume}</p> : null}
                  <div className="flex flex-wrap items-center gap-2">
                    {statut === "nouvelle" || statut === "veille" ? (
                      <form action={transformer} data-sortant>
                        <input type="hidden" name="id" value={d.id} />
                        <Bouton className="btn-primaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Faire un sujet</Bouton>
                      </form>
                    ) : null}
                    {statut === "transformee" && d.sujet_id ? <Link href={`/sujets/${d.sujet_id}`} className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Voir le sujet</Link> : null}
                    {statut === "nouvelle" ? (
                      <form action={mettreEnVeille} data-sortant><input type="hidden" name="id" value={d.id} />
                        <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Eye size={16} strokeWidth={2.4} aria-hidden />Plus tard</Bouton></form>
                    ) : null}
                    {statut === "nouvelle" || statut === "veille" ? (
                      <form action={ignorer} data-sortant><input type="hidden" name="id" value={d.id} />
                        <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><EyeOff size={16} strokeWidth={2.4} aria-hidden />Pas pour nous</Bouton></form>
                    ) : null}
                    {statut === "ignoree" || statut === "veille" ? (
                      <form action={remettreAuFlux} data-sortant><input type="hidden" name="id" value={d.id} />
                        <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Undo2 size={16} strokeWidth={2.4} aria-hidden />Remettre</Bouton></form>
                    ) : null}
                    <BoutonAction action={garderArticle} champs={{ ids: d.id }} afficherOk className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Garder</BoutonAction>
                    <span className="ml-auto flex max-w-full flex-wrap items-center gap-3">
                      <StickerFormat format={d.format_suggere} hauteur={28} rang={i} />
                      <ChoixFormat id={d.id} valeur={d.format_suggere} />
                    </span>
                  </div>
                </div>
              </CarteRapide>
            );
          })}
        </ul>
      )}

      {encore ? (
        <div className="mt-6 text-center">
          <Link href={lien({ limite: String(limite + 30) })} className="btn-secondaire">Voir plus</Link>
        </div>
      ) : null}
      <p className="secondaire discret mt-8">
        <Link href="/flux/sources" className="underline underline-offset-4">Choisir les médias suivis</Link>
      </p>
    </>
  );
}
