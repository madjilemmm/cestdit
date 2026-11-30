import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterVoix, supprimerVoix } from "./actions";

export const metadata: Metadata = { title: "Voix des jeunes" };

/** Les pupitres des jeunes prennent des couleurs qui tournent : jamais liées à une personne ou un camp. */
const PUPITRES = ["bg-rose-bulle", "bg-vert-menthe", "bg-jaune-signal"];

export default async function PageVoix({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await exigerProfil();
  const { type } = await searchParams;
  const supabase = await createClient();
  let req = supabase.from("voix_jeunes").select("*").order("created_at", { ascending: false });
  if (type === "temoignage" || type === "micro_trottoir") req = req.eq("type", type);
  const [{ data }, { data: sujets }] = await Promise.all([
    req.limit(200),
    supabase.from("sujets").select("id, titre").order("created_at", { ascending: false }).limit(300),
  ]);
  const voix = data ?? [];

  return (
    <>
      <PageTitre bandeau="C'est toi qui l'dis." titre="Voix des jeunes">
        Témoignages et micros-trottoirs. On ne garde une voix que si la personne a donné son autorisation de publication.
      </PageTitre>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Fenetre bouton="Ajouter une voix" titre="Nouvelle voix" large>
          <FormulaireAction action={ajouterVoix} envoyer="Enregistrer">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="etiquette" htmlFor="type">Type</label>
                <select id="type" name="type" className="champ"><option value="temoignage">Témoignage</option><option value="micro_trottoir">Micro-trottoir</option></select></div>
              <div><label className="etiquette" htmlFor="sujet_id">Lié au sujet (facultatif)</label>
                <select id="sujet_id" name="sujet_id" className="champ"><option value="">Aucun</option>{(sujets ?? []).map((s) => <option key={s.id} value={s.id}>{s.titre}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="prenom">Prénom</label><input id="prenom" name="prenom" required className="champ" /></div>
              <div><label className="etiquette" htmlFor="age">Âge</label><input id="age" name="age" type="number" min={10} max={99} required className="champ" /></div>
              <div className="sm:col-span-2"><label className="etiquette" htmlFor="ville">Ville</label><input id="ville" name="ville" required className="champ" /></div>
            </div>
            <div><label className="etiquette" htmlFor="texte">Ce qui a été dit</label><textarea id="texte" name="texte" rows={4} required className="champ" /></div>
            <label className="bg-jaune-signal corps-fort rounded-carte flex items-start gap-3 p-4">
              <input type="checkbox" name="autorisation_publication" className="mt-1" />
              <span>Autorisation de publication obtenue. <span className="secondaire block font-medium">Obligatoire : la personne sait que sa parole, son prénom, son âge et sa ville seront publiés.</span></span>
            </label>
          </FormulaireAction>
        </Fenetre>
        <Link href="/voix-des-jeunes" className={`pastille !min-h-9 !px-4 !text-[14px] ${!type ? "pastille-encre" : ""}`}>Toutes</Link>
        <Link href="/voix-des-jeunes?type=temoignage" className={`pastille !min-h-9 !px-4 !text-[14px] ${type === "temoignage" ? "pastille-encre" : ""}`}>Témoignages</Link>
        <Link href="/voix-des-jeunes?type=micro_trottoir" className={`pastille !min-h-9 !px-4 !text-[14px] ${type === "micro_trottoir" ? "pastille-encre" : ""}`}>Micros-trottoirs</Link>
      </div>

      {voix.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="grid gap-6 md:grid-cols-2">
          {voix.map((v, i) => (
            <li key={v.id} className="flex flex-col">
              {/* A · La Tribune : la parole posée sur un pupitre (plus étroit en bas), carton nominatif dessous. */}
              <blockquote className={`${PUPITRES[i % PUPITRES.length]} text-encre citation rounded-t-[var(--rayon-carte)] px-6 pb-6 pt-5`}
                style={{ clipPath: "polygon(0 0, 100% 0, 94% 100%, 6% 100%)" }}>
                «&nbsp;{v.texte}&nbsp;»
              </blockquote>
              <div className="bg-encre text-papier corps-fort rounded-carte -mt-1 flex flex-wrap items-center justify-between gap-3 self-start px-4 py-2">
                <span>{v.prenom}, {v.age} ans · {v.ville}</span>
                <span className="pastille !min-h-5 !text-[12px]">{v.type === "temoignage" ? "Témoignage" : "Micro-trottoir"}</span>
              </div>
              <form action={supprimerVoix} className="mt-2 self-end">
                <input type="hidden" name="id" value={v.id} /><button className="btn-secondaire !min-h-9 !px-3 !text-[14px]">Retirer</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
