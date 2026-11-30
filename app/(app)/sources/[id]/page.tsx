import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Tampon } from "@/components/Tampon";
import { BoutonAction } from "@/components/ui/BoutonAction";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterSourceContenu, basculerVerification, supprimerSourceContenu } from "../actions";

export const metadata: Metadata = { title: "Sources du contenu" };

const TYPES = [
  { id: "article", nom: "Article" }, { id: "document_officiel", nom: "Document officiel" },
  { id: "video", nom: "Vidéo" }, { id: "sondage", nom: "Sondage" }, { id: "autre", nom: "Autre" },
];

export default async function PageSourcesContenu({ params }: { params: Promise<{ id: string }> }) {
  const profil = await exigerProfil();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("sujets")
    .select("id, titre, statut, verifie_par, verifie_le, verifieur:profiles!sujets_verifie_par_fkey(nom, email)")
    .eq("id", id).maybeSingle();
  if (!s) notFound();
  const { data: sources } = await supabase.from("sources_contenu").select("*").eq("sujet_id", id).order("created_at");
  const liste = sources ?? [];
  const verifieur = s.verifieur as unknown as { nom: string | null; email: string } | null;
  const moi = s.verifie_par === profil.id;

  return (
    <>
      <p className="mb-3"><Link href="/sources" className="corps-fort text-bleu-direct underline underline-offset-4">← Sources &amp; fact-checking</Link>
        {" · "}<Link href={`/sujets/${s.id}`} className="corps-fort text-bleu-direct underline underline-offset-4">Fiche du sujet</Link></p>
      <PageTitre bandeau="Sources" titre={s.titre}>
        Une citation entre « guillemets » est <strong>mot pour mot</strong>, avec le nom, la fonction, la date et la source.
        Sans la phrase exacte, pas de guillemets.
      </PageTitre>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="flex flex-col gap-4 lg:col-span-2" aria-labelledby="t-src">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="t-src" className="titre-section">Les sources</h2>
            <Fenetre bouton="Ajouter une source" titre="Nouvelle source" large>
              <FormulaireAction action={ajouterSourceContenu} envoyer="Ajouter">
                <input type="hidden" name="sujet_id" value={s.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className="etiquette" htmlFor="type">Type</label>
                    <select id="type" name="type" className="champ">{TYPES.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}</select></div>
                  <div><label className="etiquette" htmlFor="titre">Titre de la source</label>
                    <input id="titre" name="titre" required className="champ" placeholder="Le Monde, 12 mars 2026" /></div>
                </div>
                <div><label className="etiquette" htmlFor="url">Lien</label><input id="url" name="url" type="url" className="champ" placeholder="https://…" /></div>
                <fieldset className="bg-rose-bulle rounded-carte flex flex-col gap-3 p-4">
                  <legend className="sticker-texte px-2">Une citation ? (facultatif)</legend>
                  <div><label className="etiquette" htmlFor="citation">La phrase exacte, mot pour mot</label>
                    <textarea id="citation" name="citation" rows={3} className="champ" /></div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><label className="etiquette" htmlFor="auteur_citation">Nom</label><input id="auteur_citation" name="auteur_citation" className="champ" /></div>
                    <div><label className="etiquette" htmlFor="fonction_auteur">Fonction</label><input id="fonction_auteur" name="fonction_auteur" className="champ" /></div>
                    <div><label className="etiquette" htmlFor="date_citation">Date</label><input id="date_citation" name="date_citation" type="date" className="champ" /></div>
                  </div>
                </fieldset>
                <div><label className="etiquette" htmlFor="note">Note (facultatif)</label><input id="note" name="note" className="champ" /></div>
              </FormulaireAction>
            </Fenetre>
          </div>

          {liste.length === 0 ? (
            <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie>
              <p className="secondaire discret mt-2">Il faut au moins une source pour valider ce contenu.</p></div>
          ) : (
            <ul className="flex flex-col gap-4">
              {liste.map((x) => (
                <li key={x.id} className="carte carte-blanche flex flex-col gap-3">
                  {x.citation ? (
                    <>
                      {/* A · La Tribune : la citation posée sur un pupitre, carton nominatif à côté. */}
                      <blockquote className="bg-encre text-papier citation rounded-[var(--rayon-carte)] px-6 py-5">
                        «&nbsp;{x.citation}&nbsp;»
                      </blockquote>
                      <div className="bg-encre text-papier corps-fort self-start rounded-carte px-4 py-2">
                        {x.auteur_citation}, {x.fonction_auteur} · {formaterDate(x.date_citation)}
                      </div>
                    </>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="pastille">{TYPES.find((t) => t.id === x.type)?.nom}</span>
                    <span className="corps-fort">{x.titre}</span>
                    {x.url ? (
                      <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-bleu-direct secondaire inline-flex items-center gap-1 underline underline-offset-2">
                        Ouvrir <ExternalLink size={12} strokeWidth={2.4} aria-hidden /></a>
                    ) : null}
                  </div>
                  {x.note ? <p className="secondaire discret">{x.note}</p> : null}
                  <p className="source">Source : {x.titre}</p>
                  <form action={supprimerSourceContenu} className="self-end">
                    <input type="hidden" name="id" value={x.id} /><input type="hidden" name="sujet_id" value={s.id} />
                    <button className="btn-secondaire !min-h-9 !px-3 !text-[14px]"><Trash2 size={16} strokeWidth={2.4} aria-hidden />Retirer</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4" aria-labelledby="t-verif">
          <section className="carte carte-blanche">
            <h2 id="t-verif" className="titre-carte mb-3">Vérification</h2>
            {s.verifie_par ? (
              <div className="mb-4 flex flex-col items-start gap-3">
                <Tampon>Vérifié</Tampon>
                <p className="corps">Par {verifieur?.nom?.trim() || verifieur?.email.split("@")[0]}, le {formaterDate(s.verifie_le)}.</p>
              </div>
            ) : <p className="didascalie discret mb-4">(Pas encore vérifié.)</p>}
            <BoutonAction action={basculerVerification} champs={{ sujet_id: s.id, verifier: String(!s.verifie_par) }}
              className={s.verifie_par ? "btn-secondaire" : "btn-primaire"}>
              {s.verifie_par ? (moi ? "Retirer ma vérification" : "Retirer la vérification") : "J'ai vérifié ce contenu"}
            </BoutonAction>
            <p className="secondaire discret mt-4">Coche seulement si tu as relu chaque chiffre et chaque citation face à sa source.</p>
          </section>
          <section className="bg-rose-bulle rounded-carte p-4" style={{ transform: "rotate(var(--rotation-sticker))" }}>
            <p className="sticker-texte">Traduction :</p>
            <p className="corps-fort mt-1">Pas de source + pas de vérification = pas de « Validé ». La base de données refuse.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
