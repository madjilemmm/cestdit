import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { OngletsSujets } from "@/components/OngletsSujets";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { StickerFormat } from "@/components/StickerFormat";
import { ChampsSujet } from "@/components/ChampsSujet";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { CONCEPTS, ETAPES, FORMATS, PRIORITES, formaterDate } from "@/lib/constantes";
import { listerMembres } from "@/lib/equipe";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { creerSujet } from "./actions";
import { Bouton } from "@/components/ui/Bouton";

export const metadata: Metadata = { title: "Banque de sujets" };

type Ligne = {
  id: string; titre: string; angle: string | null; format: string | null; concept: string | null;
  priorite: string; statut: string; bloque: boolean; date_prevue: string | null;
  responsable: { nom: string | null; email: string } | null;
};

export default async function PageSujets({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await exigerProfil();
  const p = await searchParams;
  const supabase = await createClient();
  const membres = await listerMembres(supabase);
  const recherche = (p.q ?? "").replace(/[,()%*\\"]/g, " ").trim();

  let req = supabase
    .from("sujets")
    .select("id, titre, angle, format, concept, priorite, statut, bloque, date_prevue, responsable:profiles!sujets_responsable_id_fkey(nom, email)");
  if (p.statut) req = req.eq("statut", p.statut);
  if (p.format) req = req.eq("format", p.format);
  if (p.concept) req = req.eq("concept", p.concept);
  if (p.priorite) req = req.eq("priorite", p.priorite);
  if (p.responsable) req = req.eq("responsable_id", p.responsable);
  if (recherche) req = req.or(`titre.ilike.%${recherche}%,angle.ilike.%${recherche}%`);
  const { data } = await req.order("created_at", { ascending: false }).limit(200);
  const sujets = (data ?? []) as unknown as Ligne[];

  return (
    <>
      <PageTitre
        titre="Sujets"
        action={
          <Fenetre bouton="Nouveau sujet" titre="Nouveau sujet">
            <FormulaireAction action={creerSujet} envoyer="Créer le sujet" fermer={false}>
              <ChampsSujet membres={membres} simple />
            </FormulaireAction>
          </Fenetre>
        }
      >
        Toutes les idées au même endroit.
      </PageTitre>
      <OngletsSujets actif="liste" />

      <form method="get" className="mb-6">
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="q">Rechercher</label>
          <input id="q" name="q" defaultValue={p.q ?? ""} placeholder="Rechercher un sujet…" className="champ min-w-60 flex-1" />
          <Bouton className="btn-primaire">Rechercher</Bouton>
        </div>
        <details className="mt-3" open={Boolean(p.statut || p.format || p.concept || p.priorite)}>
          <summary className="corps-fort cursor-pointer">Plus de filtres</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div><label className="etiquette" htmlFor="statut">Étape</label>
              <select id="statut" name="statut" defaultValue={p.statut ?? ""} className="champ"><option value="">Toutes</option>{ETAPES.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}</select></div>
            <div><label className="etiquette" htmlFor="format">Format</label>
              <select id="format" name="format" defaultValue={p.format ?? ""} className="champ"><option value="">Tous</option>{FORMATS.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}</select></div>
            <div><label className="etiquette" htmlFor="concept">Concept</label>
              <select id="concept" name="concept" defaultValue={p.concept ?? ""} className="champ"><option value="">Tous</option>{CONCEPTS.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.nom}</option>)}</select></div>
            <div><label className="etiquette" htmlFor="priorite">Priorité</label>
              <select id="priorite" name="priorite" defaultValue={p.priorite ?? ""} className="champ"><option value="">Toutes</option>{PRIORITES.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></div>
          </div>
          <p className="mt-3"><Link href="/sujets" className="corps-fort text-bleu-direct underline underline-offset-4">Tout effacer</Link></p>
        </details>
      </form>

      {sujets.length === 0 ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie>
          <p className="corps discret mt-2">Crée un sujet, ou fais-en un depuis une dépêche des actus.</p></div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {sujets.map((s, i) => (
            <li key={s.id}>
              <Link href={`/sujets/${s.id}`} className="carte flex h-full flex-col gap-3 no-underline">
                <div className="flex flex-wrap items-center gap-3">
                  <StickerFormat format={s.format} hauteur={30} rang={i} />
                  <PastilleStatut statut={s.statut} bloque={s.bloque} />
                  {s.priorite === "haute" ? <span className="pastille pastille-jaune">Priorité haute</span> : null}
                </div>
                <h2 className="titre-carte">{s.titre}</h2>
                {s.angle ? <p className="corps discret line-clamp-3">{s.angle}</p> : null}
                <p className="secondaire discret mt-auto">
                  {s.concept ? `Concept ${s.concept} · ${CONCEPTS.find((c) => c.id === s.concept)?.nom} · ` : ""}
                  {s.responsable ? (s.responsable.nom?.trim() || s.responsable.email.split("@")[0]) : "Sans responsable"}
                  {s.date_prevue ? ` · ${formaterDate(s.date_prevue)}` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
