import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Lightbulb, Trash2 } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Bouton } from "@/components/ui/Bouton";
import { BoutonResultat } from "@/components/ui/BoutonResultat";
import { CarteRapide } from "@/components/ui/CarteRapide";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import type { MotCle } from "@/lib/flux/score";
import { fusionner, type Tendance } from "@/lib/veille/fusion";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { actualiserTendances, noterTendance, retirerTendance, tendanceEnSujet } from "./actions";

export const metadata: Metadata = { title: "Réseaux sociaux" };
export const maxDuration = 60;

const NOMS: Record<string, string> = { google: "Google", fediverse: "Fediverse", tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", x: "X", autre: "Autre" };

export default async function PageVeille({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await exigerProfil();
  const { vue } = await searchParams;
  const supabase = await createClient();
  const aujourdhui = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
  const hier = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date(Date.now() - 86_400_000));

  const [{ data }, { data: mots }] = await Promise.all([
    supabase.from("tendances").select("id, plateforme, libelle, url, detail, rang, volume, origine, jour, recupere_le").in("jour", [aujourdhui, hier]).order("recupere_le", { ascending: false }).limit(300),
    supabase.from("mots_cles").select("mot, categorie, poids, format, actif"),
  ]);
  const lignes = (data ?? []) as unknown as (Tendance & { jour: string; recupere_le: string })[];
  // Le jour le plus récent qui a des données (le matin tôt, aujourd'hui peut être vide).
  const jourRetenu = lignes.some((l) => l.jour === aujourdhui) ? aujourdhui : hier;
  const duJour = lignes.filter((l) => l.jour === jourRetenu);
  const groupes = fusionner(duJour, (mots ?? []) as MotCle[]);
  const utiles = groupes.filter((g) => g.themes.length > 0 || g.plateformes.length > 1 || g.tendances.some((t) => t.origine === "manuel"));
  const liste = (vue === "tout" ? groupes : utiles).slice(0, 25);
  const maj = lignes.filter((l) => l.origine === "auto")[0]?.recupere_le;
  const il_y_a = maj ? Math.max(1, Math.round((Date.now() - new Date(maj).getTime()) / 60_000)) : null;

  return (
    <>
      <PageTitre
        titre="Réseaux sociaux"
        action={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Fenetre variante="secondaire" bouton="Noter une tendance" titre="Une tendance repérée">
              <FormulaireAction action={noterTendance} envoyer="Noter">
                <div><label className="etiquette" htmlFor="plateforme">Où tu l'as vue</label>
                  <select id="plateforme" name="plateforme" className="champ">
                    <option value="tiktok">TikTok</option><option value="instagram">Instagram</option><option value="youtube">YouTube</option><option value="x">X</option><option value="autre">Autre</option>
                  </select></div>
                <div><label className="etiquette" htmlFor="libelle">La tendance (sujet, hashtag, son, format…)</label><input id="libelle" name="libelle" required className="champ" /></div>
                <div><label className="etiquette" htmlFor="detail">Un mot dessus (facultatif)</label><input id="detail" name="detail" className="champ" /></div>
                <div><label className="etiquette" htmlFor="url">Lien (facultatif)</label><input id="url" name="url" type="url" className="champ" placeholder="https://…" /></div>
              </FormulaireAction>
            </Fenetre>
            <BoutonResultat action={actualiserTendances} attente="Lecture…">Actualiser</BoutonResultat>
          </div>
        }
      >
        Ce qui est tendance en ce moment, et ce qui touche tes thèmes.
      </PageTitre>

      <div className="carte mb-6 !p-4">
        <p className="corps-fort">Sources lues automatiquement : <span className="font-extrabold">Google Trends France</span> (ce que les gens cherchent) et le <span className="font-extrabold">fediverse francophone</span> (hashtags et articles les plus partagés).</p>
        <p className="secondaire discret mt-1">TikTok, Instagram, YouTube et X ne partagent pas leurs tendances gratuitement : note-les à la main avec « Noter une tendance », elles rejoignent la liste. {il_y_a ? `Dernière lecture : il y a ${il_y_a < 90 ? `${il_y_a} min` : `${Math.round(il_y_a / 60)} h`}.` : ""}</p>
      </div>

      <nav aria-label="Affichage" className="onglets mb-6">
        <Link href="/veille" className="onglet" aria-current={vue !== "tout" ? "page" : undefined}>Utile pour nous ({utiles.length})</Link>
        <Link href="/veille?vue=tout" className="onglet" aria-current={vue === "tout" ? "page" : undefined}>Tout ({groupes.length})</Link>
      </nav>

      {liste.length === 0 ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie>
          <p className="corps discret mt-2">Clique sur « Actualiser » pour lire les tendances.</p></div>
      ) : (
        <ol className="flex flex-col gap-3">
          {liste.map((g, i) => {
            const manuel = g.tendances.find((t) => t.origine === "manuel");
            return (
              <CarteRapide key={`${g.libelle}-${i}`} className="carte flex items-start gap-4">
                <span className="bg-jaune-signal font-display flex size-11 shrink-0 items-center justify-center rounded-pastille text-[18px]" aria-label={`Numéro ${i + 1}`}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    {g.plateformes.map((p) => <span key={p} className="pastille">{NOMS[p] ?? p}</span>)}
                    {g.plateformes.length > 1 ? <span className="surligne texte-fort">Partout</span> : null}
                    {g.themes.slice(0, 3).map((t) => <span key={t} className="pastille pastille-jaune">{t}</span>)}
                  </div>
                  <h2 className="titre-carte">
                    {g.url ? <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 no-underline hover:underline">{g.libelle}<ExternalLink size={14} strokeWidth={2.4} aria-label="Ouvrir" className="mt-1.5 shrink-0" /></a> : g.libelle}
                  </h2>
                  {g.detail ? <p className="corps discret mt-1">{g.detail}</p> : null}
                  <p className="secondaire discret mt-1">{[...new Set(g.tendances.map((t) => t.volume).filter(Boolean))].slice(0, 2).join(" · ")}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <form action={tendanceEnSujet} data-sortant>
                      <input type="hidden" name="libelle" value={g.libelle} /><input type="hidden" name="url" value={g.url ?? ""} />
                      <input type="hidden" name="detail" value={g.detail ?? ""} /><input type="hidden" name="plateformes" value={g.plateformes.map((p) => NOMS[p] ?? p).join(" + ")} />
                      <Bouton className="btn-primaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Faire un sujet</Bouton>
                    </form>
                    {manuel ? (
                      <form action={retirerTendance}><input type="hidden" name="id" value={manuel.id} />
                        <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Trash2 size={16} strokeWidth={2.4} aria-hidden />Retirer</Bouton></form>
                    ) : null}
                  </div>
                </div>
              </CarteRapide>
            );
          })}
        </ol>
      )}
    </>
  );
}
