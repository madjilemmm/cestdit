import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, FileText, ExternalLink } from "lucide-react";
import { ChampsSujet } from "@/components/ChampsSujet";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { StickerFormat } from "@/components/StickerFormat";
import { Tampon } from "@/components/Tampon";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { ETAPES, formaterDate } from "@/lib/constantes";
import { listerMembres } from "@/lib/equipe";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { majSujet, supprimerSujet } from "../actions";
import { PublicationsSujet } from "@/components/PublicationsSujet";
import { ActeursSujet } from "@/components/ActeursSujet";
import { Bouton } from "@/components/ui/Bouton";

export const metadata: Metadata = { title: "Sujet" };

export default async function PageSujet({ params }: { params: Promise<{ id: string }> }) {
  await exigerProfil();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("sujets")
    .select("*, verifieur:profiles!sujets_verifie_par_fkey(nom, email), depeche:depeches!sujets_depeche_id_fkey(titre, lien)")
    .eq("id", id)
    .maybeSingle();
  if (!s) notFound();

  const [membres, { count: nbSources }, { data: script }] = await Promise.all([
    listerMembres(supabase),
    supabase.from("sources_contenu").select("id", { count: "exact", head: true }).eq("sujet_id", id),
    supabase.from("scripts").select("ils_lont_dit, on_texplique, cest_dit").eq("sujet_id", id).maybeSingle(),
  ]);
  const verifieur = s.verifieur as { nom: string | null; email: string } | null;
  const depeche = s.depeche as { titre: string; lien: string } | null;
  const motsScript = script ? `${script.ils_lont_dit} ${script.on_texplique} ${script.cest_dit}`.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <>
      <p className="mb-3"><Link href="/sujets" className="corps-fort text-bleu-direct underline underline-offset-4">← Sujets</Link></p>
      <PageTitre titre={s.titre}>
        <div className="flex flex-wrap items-center gap-3">
          <StickerFormat format={s.format} hauteur={34} />
          <PastilleStatut statut={s.statut} bloque={s.bloque} />
          <span className="secondaire discret">Créé le {formaterDate(s.created_at)}</span>
        </div>
      </PageTitre>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="carte lg:col-span-2" aria-labelledby="t-fiche">
          <h2 id="t-fiche" className="titre-section mb-4">Le sujet</h2>
          <FormulaireAction action={majSujet} reinitialiser={false} fermer={false}>
            <input type="hidden" name="id" value={s.id} />
            <ChampsSujet
              membres={membres}
              v={s}
              extra={
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="etiquette" htmlFor="statut">Où il en est</label>
                      <select id="statut" name="statut" defaultValue={s.statut} className="champ">
                        {ETAPES.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="corps-fort flex min-h-11 items-center gap-2"><input type="checkbox" name="bloque" defaultChecked={s.bloque} /> Il est bloqué</label>
                    </div>
                  </div>
                  <div>
                    <label className="etiquette" htmlFor="motif_blocage">Pourquoi il est bloqué (si c&apos;est le cas)</label>
                    <input id="motif_blocage" name="motif_blocage" defaultValue={s.motif_blocage ?? ""} className="champ" />
                  </div>
                </>
              }
            />
          </FormulaireAction>
        </section>

        <div className="flex flex-col gap-5">
          <section className="carte" aria-labelledby="t-src">
            <h2 id="t-src" className="titre-carte mb-2">Sources et vérification</h2>
            <p className="corps mb-3">{nbSources ?? 0} source{(nbSources ?? 0) > 1 ? "s" : ""} attachée{(nbSources ?? 0) > 1 ? "s" : ""}.</p>
            {s.verifie_par ? (
              <div className="mb-3 flex items-center gap-3"><Tampon animer={false}>Vérifié</Tampon>
                <span className="secondaire">par {verifieur?.nom?.trim() || verifieur?.email.split("@")[0]}</span></div>
            ) : <p className="didascalie discret mb-3">(Pas encore vérifié.)</p>}
            <Link href={`/sources/${s.id}`} className="btn-secondaire"><BadgeCheck size={18} strokeWidth={2.4} aria-hidden />Ouvrir les sources</Link>
          </section>

          <section className="carte" aria-labelledby="t-script">
            <h2 id="t-script" className="titre-carte mb-2">Script</h2>
            <p className="corps mb-3">{motsScript > 0 ? `${motsScript} mots écrits.` : "Pas encore écrit."}</p>
            <Link href={`/scripts/${s.id}`} className="btn-secondaire"><FileText size={18} strokeWidth={2.4} aria-hidden />Ouvrir le script</Link>
          </section>

          {depeche ? (
            <section className="carte">
              <h2 className="titre-carte mb-2">Née d&apos;une dépêche</h2>
              <p className="corps mb-2">{depeche.titre}</p>
              <a href={depeche.lien} target="_blank" rel="noopener noreferrer" className="corps-fort text-bleu-direct inline-flex items-center gap-1 underline underline-offset-4">
                Lire l&apos;article <ExternalLink size={14} strokeWidth={2.4} aria-hidden /></a>
            </section>
          ) : null}
        </div>

        <section className="carte lg:col-span-2" aria-labelledby="t-pub">
          <h2 id="t-pub" className="titre-carte mb-3">Quand ça sort</h2>
          <PublicationsSujet sujetId={s.id} />
        </section>
        <section className="carte" aria-labelledby="t-act">
          <h2 id="t-act" className="titre-carte mb-2">Qui est cité</h2>
          <ActeursSujet sujetId={s.id} />
        </section>
      </div>

      <div className="mt-8">
        <Fenetre variante="secondaire" bouton="Supprimer ce sujet" titre="Supprimer ce sujet ?">
          <p className="corps mb-4">Ses sources, son script et ses publications prévues disparaissent aussi. On ne revient pas en arrière.</p>
          <form action={supprimerSujet} className="flex justify-end">
            <input type="hidden" name="id" value={s.id} />
            <Bouton className="btn-tampon px-5 py-3">Supprimer</Bouton>
          </form>
        </Fenetre>
      </div>
    </>
  );
}
