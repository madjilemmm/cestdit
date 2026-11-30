import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Lightbulb, Trash2 } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Bouton } from "@/components/ui/Bouton";
import { BoutonAction } from "@/components/ui/BoutonAction";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDate } from "@/lib/constantes";
import { enCommun, jaccard, jetons, nettoyerHtml } from "@/lib/flux/texte";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterArticle, dossierEnSujet, enregistrerDossier, retirerArticle } from "./actions";
import { ComparaisonIA } from "./ComparaisonIA";

export const metadata: Metadata = { title: "Bibliothèque" };

type Dep = { id: string; titre: string; resume: string | null; lien: string; publiee_le: string | null; score: number; source_id: string | null; sources_flux: { nom: string; note: string | null } | null };
type Dossier = { articles: Dep[]; medias: number; score: number; officiels: number };
type Gardee = { id: string; groupe: string | null; titre: string; url: string; media: string | null; resume: string | null; pourquoi: string | null; tags: string[]; created_at: string };

const OFFICIEL = /institution|service de l.état|chaîne parlementaire|service public/i;

/** Regroupe les articles de médias différents qui parlent du même sujet : un « dossier croisé ». */
function croiser(deps: Dep[]): Dossier[] {
  const jet = deps.map((d) => jetons(d.titre));
  const parent = deps.map((_, i) => i);
  const racine = (i: number): number => (parent[i] === i ? i : (parent[i] = racine(parent[i])));
  for (let i = 0; i < deps.length; i++) for (let j = i + 1; j < deps.length; j++) {
    if (deps[i].source_id === deps[j].source_id) continue;
    if (enCommun(jet[i], jet[j]) >= 3 && jaccard(jet[i], jet[j]) >= 0.35) parent[racine(j)] = racine(i);
  }
  const groupes = new Map<number, Dep[]>();
  deps.forEach((d, i) => groupes.set(racine(i), [...(groupes.get(racine(i)) ?? []), d]));
  return [...groupes.values()]
    .map((articles) => {
      const parMedia = new Map<string, Dep>();
      for (const a of articles.sort((x, y) => y.score - x.score)) if (!parMedia.has(a.source_id ?? a.id)) parMedia.set(a.source_id ?? a.id, a); // un article par média
      const uniques = [...parMedia.values()];
      return { articles: uniques, medias: uniques.length, score: Math.max(...uniques.map((a) => a.score)), officiels: uniques.filter((a) => OFFICIEL.test(a.sources_flux?.note ?? "")).length };
    })
    .filter((d) => d.medias >= 2)
    .sort((a, b) => b.medias - a.medias || b.score - a.score);
}

export default async function PageBibliotheque({ searchParams }: { searchParams: Promise<{ vue?: string; q?: string; tag?: string }> }) {
  await exigerProfil();
  const p = await searchParams;
  const vue = p.vue === "gardes" ? "gardes" : "croises";
  const supabase = await createClient();

  return (
    <>
      <PageTitre
        titre="Bibliothèque"
        action={
          <Fenetre bouton="Ajouter un article" titre="Garder un article" large>
            <FormulaireAction action={ajouterArticle} envoyer="Garder">
              <div><label className="etiquette" htmlFor="titre">Titre</label><input id="titre" name="titre" required className="champ" /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="etiquette" htmlFor="url">Lien</label><input id="url" name="url" type="url" required className="champ" placeholder="https://…" /></div>
                <div><label className="etiquette" htmlFor="media">Média</label><input id="media" name="media" className="champ" /></div>
              </div>
              <div><label className="etiquette" htmlFor="pourquoi">Pourquoi c&apos;est utile pour nous</label><textarea id="pourquoi" name="pourquoi" rows={2} className="champ" /></div>
              <div><label className="etiquette" htmlFor="tags">Tags (séparés par des virgules)</label><input id="tags" name="tags" className="champ" placeholder="logement, budget" /></div>
            </FormulaireAction>
          </Fenetre>
        }
      >
        Les articles fiables à lire, surtout ceux que plusieurs médias couvrent : on les croise.
      </PageTitre>

      <nav aria-label="Affichage" className="onglets mb-6">
        <Link href="/bibliotheque" className="onglet" aria-current={vue === "croises" ? "page" : undefined}>À lire, croisés</Link>
        <Link href="/bibliotheque?vue=gardes" className="onglet" aria-current={vue === "gardes" ? "page" : undefined}>Ma bibliothèque</Link>
      </nav>

      {vue === "croises" ? <Croises supabase={supabase} /> : <Gardes supabase={supabase} q={p.q} tag={p.tag} />}
    </>
  );
}

async function Croises({ supabase }: { supabase: Awaited<ReturnType<typeof createClient>> }) {
  const { data } = await supabase
    .from("depeches").select("id, titre, resume, lien, publiee_le, score, source_id, sources_flux(nom, note)")
    .neq("statut", "ignoree").gte("publiee_le", new Date(Date.now() - 7 * 86_400_000).toISOString()).order("score", { ascending: false }).limit(500);
  const dossiers = croiser((data ?? []) as unknown as Dep[]).slice(0, 15);

  if (dossiers.length === 0) {
    return <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie><p className="corps discret mt-2">Un dossier apparaît quand au moins deux médias couvrent le même sujet. Clique sur « Actualiser » dans Actus du jour.</p></div>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {dossiers.map((d) => {
        const idsListe = d.articles.map((a) => a.id).join(",");
        return (
          <li key={idsListe} className="carte flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pastille pastille-jaune">{d.medias} médias</span>
              {d.officiels > 0 ? <span className="pastille pastille-menthe">{d.officiels} source{d.officiels > 1 ? "s" : ""} officielle{d.officiels > 1 ? "s" : ""}</span> : null}
            </div>
            <h2 className="titre-carte">{nettoyerHtml(d.articles[0].titre)}</h2>
            <ul className="flex flex-col gap-2">
              {d.articles.map((a) => (
                <li key={a.id} className="border-trait-papier flex flex-wrap items-baseline gap-x-3 border-b-2 pb-2 last:border-0 last:pb-0">
                  <span className="corps-fort min-w-36">{a.sources_flux?.nom ?? "Média"}</span>
                  <a href={a.lien} target="_blank" rel="noopener noreferrer" className="corps inline-flex min-w-0 flex-1 items-start gap-1 underline underline-offset-2">{nettoyerHtml(a.titre)}<ExternalLink size={12} strokeWidth={2.4} aria-hidden className="mt-1.5 shrink-0" /></a>
                  <span className="secondaire discret">{formaterDate(a.publiee_le, { day: "numeric", month: "short" })}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-start gap-2">
              <BoutonAction action={enregistrerDossier} champs={{ ids: idsListe }} className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Garder le dossier</BoutonAction>
              <form action={dossierEnSujet}><input type="hidden" name="ids" value={idsListe} />
                <Bouton className="btn-primaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Faire un sujet</Bouton></form>
            </div>
            <ComparaisonIA ids={idsListe} />
          </li>
        );
      })}
    </ul>
  );
}

async function Gardes({ supabase, q, tag }: { supabase: Awaited<ReturnType<typeof createClient>>; q?: string; tag?: string }) {
  const recherche = (q ?? "").replace(/[,()%*\\"]/g, " ").trim();
  let req = supabase.from("bibliotheque").select("*");
  if (tag) req = req.contains("tags", [tag.toLowerCase()]);
  if (recherche) req = req.or(`titre.ilike.%${recherche}%,pourquoi.ilike.%${recherche}%,media.ilike.%${recherche}%`);
  const { data } = await req.order("created_at", { ascending: false }).limit(300);
  const articles = ((data ?? []) as unknown as Gardee[]).map((a) => ({ ...a, tags: a.tags ?? [] }));
  const { data: tousTags } = await supabase.from("bibliotheque").select("tags");
  const tags = [...new Set((tousTags ?? []).flatMap((x) => (x.tags as string[]) ?? []))].sort();

  // Les articles d'un même dossier sont regroupés dans une seule carte.
  const blocs: Gardee[][] = [];
  const vus = new Map<string, Gardee[]>();
  for (const a of articles) {
    if (a.groupe) { const b = vus.get(a.groupe); if (b) { b.push(a); continue; } const nouveau = [a]; vus.set(a.groupe, nouveau); blocs.push(nouveau); }
    else blocs.push([a]);
  }

  return (
    <>
      <form method="get" className="mb-6 flex flex-wrap gap-2">
        <input type="hidden" name="vue" value="gardes" />
        <label className="sr-only" htmlFor="q">Rechercher</label>
        <input id="q" name="q" defaultValue={q ?? ""} placeholder="Rechercher dans la bibliothèque…" className="champ min-w-60 flex-1" />
        {tags.length > 0 ? (
          <><label className="sr-only" htmlFor="tag">Tag</label>
            <select id="tag" name="tag" defaultValue={tag ?? ""} className="champ !w-auto"><option value="">Tous les tags</option>{tags.map((t) => <option key={t} value={t}>{t}</option>)}</select></>
        ) : null}
        <button className="btn-primaire">Rechercher</button>
      </form>
      {blocs.length === 0 ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie><p className="corps discret mt-2">Garde un article ou un dossier croisé : il sera là quand tu en auras besoin.</p></div>
      ) : (
        <ul className="flex flex-col gap-4">
          {blocs.map((b) => (
            <li key={b[0].id} className="carte flex flex-col gap-3">
              {b.length > 1 ? <span className="pastille pastille-jaune self-start">Dossier croisé · {b.length} médias</span> : null}
              {b.map((a) => (
                <div key={a.id} className="flex flex-col gap-1">
                  <h2 className="titre-carte"><a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 no-underline hover:underline">{a.titre}<ExternalLink size={14} strokeWidth={2.4} aria-label="Ouvrir" className="mt-1.5 shrink-0" /></a></h2>
                  <p className="source">{a.media ?? "Média"} · gardé le {formaterDate(a.created_at)}</p>
                  {a.pourquoi ? <p className="corps"><span className="surligne">Pourquoi</span> {a.pourquoi}</p> : null}
                  {(a.tags ?? []).length > 0 ? <p className="flex flex-wrap gap-2">{(a.tags ?? []).map((t) => <Link key={t} href={`/bibliotheque?vue=gardes&tag=${encodeURIComponent(t)}`} className="pastille no-underline">{t}</Link>)}</p> : null}
                </div>
              ))}
              <form action={retirerArticle} className="self-end">
                <input type="hidden" name="id" value={b[0].id} /><input type="hidden" name="groupe" value={b[0].groupe ?? ""} />
                <Bouton className="btn-secondaire !min-h-11 lg:!min-h-9 !px-3 !text-[14px]"><Trash2 size={16} strokeWidth={2.4} aria-hidden />Retirer{b.length > 1 ? " le dossier" : ""}</Bouton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
