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
      <PageTitre bandeau="Ils l'ont dit" titre="Flux d'actualité">
        Les dépêches politiques du moment, triées par pertinence. Le score vient de règles simples (pas d&apos;IA) :
        mots-clés jeunes et institutionnels, nombre de médias qui en parlent, fraîcheur.
      </PageTitre>

      <div className="mb-6"><BoutonActualiser /></div>

      <nav aria-label="Statut" className="mb-4 flex flex-wrap gap-2">
        {ONGLETS.map((o) => (
          <Link key={o.id} href={lien({ statut: o.id, limite: "" })}
            className={`pastille !min-h-9 !px-4 !text-[14px] ${statut === o.id ? "pastille-encre" : ""}`}
            aria-current={statut === o.id ? "page" : undefined}>
            {o.nom}
          </Link>
        ))}
      </nav>

      <form method="get" className="carte carte-blanche mb-6 grid gap-3 !p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input type="hidden" name="statut" value={statut} />
        <div className="lg:col-span-2">
          <label htmlFor="q" className="etiquette">Recherche</label>
          <input id="q" name="q" defaultValue={p.q ?? ""} placeholder="Un mot, un nom…" className="champ" />
        </div>
        <div>
          <label htmlFor="source" className="etiquette">Source</label>
          <select id="source" name="source" defaultValue={p.source ?? ""} className="champ">
            <option value="">Toutes</option>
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
          <label htmlFor="periode" className="etiquette">Période</label>
          <select id="periode" name="periode" defaultValue={p.periode ?? ""} className="champ">
            <option value="">Tout</option>
            <option value="24h">24 heures</option>
            <option value="3j">3 jours</option>
            <option value="7j">7 jours</option>
            <option value="30j">30 jours</option>
          </select>
        </div>
        <div>
          <label htmlFor="tri" className="etiquette">Trier par</label>
          <select id="tri" name="tri" defaultValue={tri} className="champ">
            <option value="score">Pertinence</option>
            <option value="date">Date</option>
          </select>
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
          <button type="submit" className="btn-primaire">Filtrer</button>
          <Link href={lien({ q: "", source: "", format: "", periode: "", tri: "", limite: "" })} className="btn-secondaire">Réinitialiser</Link>
        </div>
      </form>

      {liste.length === 0 ? (
        <div className="carte carte-blanche">
          <Didascalie>{statut === "nouvelle" ? DIDASCALIES.aucuneDepeche : DIDASCALIES.vide}</Didascalie>
          {statut === "nouvelle" ? <p className="secondaire discret mt-2">Clique sur « Actualiser » pour aller chercher les dépêches.</p> : null}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {liste.map((d, i) => {
            const chaud = d.nb_sources >= seuilChaud;
            return (
              <li key={d.id} className="carte carte-blanche flex flex-col gap-4 sm:flex-row">
                <div className="flex shrink-0 flex-row items-center gap-3 sm:w-28 sm:flex-col sm:items-center">
                  <Point valeur={Math.round(d.score)} libelle="points" taille={64} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-3">
                    <StickerFormat format={d.format_suggere} hauteur={30} rang={i} />
                    {chaud ? (
                      <span className="surligne texte-fort inline-block px-2" style={{ transform: "rotate(var(--rotation-surligneur))" }}>
                        Sujet chaud · {d.nb_sources} sources
                      </span>
                    ) : null}
                    <span className="secondaire discret">{formaterDate(d.publiee_le, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <h2 className="titre-carte mb-2">{d.titre}</h2>
                  {d.resume ? <p className="corps discret mb-3 line-clamp-3">{d.resume}</p> : null}
                  <div className="flex flex-wrap items-center gap-2">
                    {statut === "nouvelle" || statut === "veille" ? (
                      <form action={transformer}>
                        <input type="hidden" name="id" value={d.id} />
                        <button className="btn-primaire !min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Transformer en sujet</button>
                      </form>
                    ) : null}
                    {statut === "transformee" && d.sujet_id ? <Link href={`/sujets/${d.sujet_id}`} className="btn-secondaire !min-h-10 !px-4 !text-[14px]">Voir le sujet</Link> : null}
                    {statut === "nouvelle" ? (
                      <form action={mettreEnVeille}><input type="hidden" name="id" value={d.id} />
                        <button className="btn-secondaire !min-h-10 !px-4 !text-[14px]"><Eye size={16} strokeWidth={2.4} aria-hidden />À garder en veille</button></form>
                    ) : null}
                    {statut === "nouvelle" || statut === "veille" ? (
                      <form action={ignorer}><input type="hidden" name="id" value={d.id} />
                        <button className="btn-secondaire !min-h-10 !px-4 !text-[14px]"><EyeOff size={16} strokeWidth={2.4} aria-hidden />Ignorer</button></form>
                    ) : null}
                    {statut === "ignoree" || statut === "veille" ? (
                      <form action={remettreAuFlux}><input type="hidden" name="id" value={d.id} />
                        <button className="btn-secondaire !min-h-10 !px-4 !text-[14px]"><Undo2 size={16} strokeWidth={2.4} aria-hidden />Remettre au flux</button></form>
                    ) : null}
                    <ChoixFormat id={d.id} valeur={d.format_suggere} />
                  </div>
                  <p className="source mt-3 flex flex-wrap items-center gap-2">
                    Source : {d.sources_flux?.nom ?? "inconnue"} ·
                    <a href={d.lien} target="_blank" rel="noopener noreferrer" className="text-bleu-direct inline-flex items-center gap-1 underline underline-offset-2">
                      Lire l&apos;article <ExternalLink size={12} strokeWidth={2.4} aria-hidden />
                    </a>
                  </p>
                </div>
              </li>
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
        <Link href="/flux/sources" className="underline underline-offset-4">Gérer les sources RSS</Link>
      </p>
    </>
  );
}
