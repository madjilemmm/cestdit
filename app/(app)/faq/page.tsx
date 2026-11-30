import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ChampsFaq } from "@/components/ChampsFaq";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Tampon } from "@/components/Tampon";
import { Bouton } from "@/components/ui/Bouton";
import { BoutonAction } from "@/components/ui/BoutonAction";
import { CopierTexte } from "@/components/ui/CopierTexte";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterFaq, majFaq, supprimerFaq, verifierFaq } from "./actions";

export const metadata: Metadata = { title: "FAQ & éléments de langage" };

type Ligne = {
  id: string; question: string; reponse: string; argumentaire: string | null; a_eviter: string | null; categorie: string | null;
  sources: { titre: string; url: string | null }[]; verifie_par: string | null; verifie_le: string | null; modifie_le: string;
  verifieur: { nom: string | null; email: string } | null;
};

export default async function PageFaq({ searchParams }: { searchParams: Promise<{ q?: string; categorie?: string }> }) {
  await exigerProfil();
  const p = await searchParams;
  const supabase = await createClient();
  const recherche = (p.q ?? "").replace(/[,()%*\\"]/g, " ").trim();
  let req = supabase.from("faq").select("*, verifieur:profiles!faq_verifie_par_fkey(nom, email)");
  if (p.categorie) req = req.eq("categorie", p.categorie);
  if (recherche) req = req.or(`question.ilike.%${recherche}%,reponse.ilike.%${recherche}%,argumentaire.ilike.%${recherche}%`);
  const [{ data }, { data: cats }] = await Promise.all([
    req.order("categorie", { nullsFirst: false }).order("modifie_le", { ascending: false }).limit(300),
    supabase.from("faq").select("categorie"),
  ]);
  const lignes = (data ?? []) as unknown as Ligne[];
  const categories = [...new Set((cats ?? []).map((c) => c.categorie as string | null).filter((c): c is string => Boolean(c)))].sort();

  return (
    <>
      <PageTitre
        titre="FAQ & éléments de langage"
        action={
          <Fenetre bouton="Ajouter une question" titre="Nouvel élément de langage" large>
            <FormulaireAction action={ajouterFaq} envoyer="Ajouter" reinitialiser={false}><ChampsFaq categories={categories} /></FormulaireAction>
          </Fenetre>
        }
      >
        Les questions qu&apos;on nous pose, et ce qu&apos;on répond : la même chose pour toute l&apos;équipe.
      </PageTitre>

      <form method="get" className="mb-6 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="q">Rechercher</label>
        <input id="q" name="q" defaultValue={p.q ?? ""} placeholder="Rechercher une question, un mot…" className="champ min-w-60 flex-1" />
        {categories.length > 0 ? (
          <><label className="sr-only" htmlFor="categorie">Catégorie</label>
            <select id="categorie" name="categorie" defaultValue={p.categorie ?? ""} className="champ !w-auto"><option value="">Toutes les catégories</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></>
        ) : null}
        <button className="btn-primaire">Rechercher</button>
        {p.q || p.categorie ? <Link href="/faq" className="btn-secondaire">Tout effacer</Link> : null}
      </form>

      {lignes.length === 0 ? (
        <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie>
          <p className="corps discret mt-2">Ajoute une première question. L&apos;IA peut te proposer un brouillon de réponse.</p></div>
      ) : (
        <ul className="flex flex-col gap-4">
          {lignes.map((l) => (
            <li key={l.id} className="carte flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {l.categorie ? <span className="pastille">{l.categorie}</span> : null}
                {l.verifie_par ? <Tampon animer={false}>Vérifié</Tampon> : <span className="pastille pastille-jaune">À vérifier</span>}
                {l.verifie_par ? <span className="secondaire discret">par {l.verifieur?.nom?.trim() || l.verifieur?.email.split("@")[0]}, le {formaterDate(l.verifie_le)}</span> : null}
              </div>
              <h2 className="titre-carte">{l.question}</h2>
              <div className="bg-papier rounded-carte p-4">
                <p className="bandeau mb-2">Ce qu&apos;on dit</p>
                <p className="texte-fort whitespace-pre-line">{l.reponse}</p>
                <div className="mt-3"><CopierTexte texte={l.reponse} libelle="Copier la réponse" /></div>
              </div>
              {l.argumentaire || l.a_eviter ? (
                <details>
                  <summary className="corps-fort cursor-pointer">Les faits derrière, et ce qu&apos;il faut éviter</summary>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    {l.argumentaire ? <div><p className="bandeau mb-1">Les faits et arguments</p><p className="corps whitespace-pre-line">{l.argumentaire}</p></div> : null}
                    {l.a_eviter ? <div><p className="bandeau mb-1">À éviter de dire</p><p className="corps whitespace-pre-line">{l.a_eviter}</p></div> : null}
                  </div>
                </details>
              ) : null}
              {l.sources.length > 0 ? (
                <p className="source flex flex-wrap gap-x-4 gap-y-1">
                  {l.sources.map((s, i) => s.url
                    ? <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="text-bleu-direct inline-flex items-center gap-1 underline">Source : {s.titre} <ExternalLink size={12} strokeWidth={2.4} aria-hidden /></a>
                    : <span key={i}>Source : {s.titre}</span>)}
                </p>
              ) : <p className="secondaire discret">Pas de source : ajoutes-en une pour pouvoir vérifier.</p>}
              <div className="flex flex-wrap items-start gap-2">
                <BoutonAction action={verifierFaq} champs={{ id: l.id, verifier: String(!l.verifie_par) }} className={l.verifie_par ? "btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]" : "btn-primaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"}>
                  {l.verifie_par ? "Retirer la vérification" : "J'ai vérifié"}
                </BoutonAction>
                <Fenetre variante="secondaire" bouton="Modifier" titre="Modifier l'élément de langage" large>
                  <FormulaireAction action={majFaq} reinitialiser={false}><ChampsFaq v={l} categories={categories} /></FormulaireAction>
                </Fenetre>
                <form action={supprimerFaq}><input type="hidden" name="id" value={l.id} />
                  <Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Supprimer</Bouton></form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
