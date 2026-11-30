import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Ban, CircleCheck } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { StickerFormat } from "@/components/StickerFormat";
import { BoutonAction } from "@/components/ui/BoutonAction";
import { ETAPES, formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { basculerBlocage, deplacer } from "./actions";

export const metadata: Metadata = { title: "Pipeline" };

type Carte = {
  id: string; titre: string; format: string | null; statut: string; bloque: boolean; motif_blocage: string | null;
  priorite: string; date_prevue: string | null; responsable: { nom: string | null; email: string } | null;
};

export default async function PagePipeline() {
  await exigerProfil();
  const supabase = await createClient();
  const { data } = await supabase
    .from("sujets")
    .select("id, titre, format, statut, bloque, motif_blocage, priorite, date_prevue, responsable:profiles!sujets_responsable_id_fkey(nom, email)")
    .order("date_prevue", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(500);
  const cartes = (data ?? []) as unknown as Carte[];
  const aujourdhui = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageTitre bandeau="De l'idée à la publication" titre="Pipeline">
        Chaque carte avance d&apos;une colonne à la fois. Pour passer en « Validé », il faut une source et la case « Vérifié par ».
      </PageTitre>
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-6 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
        {ETAPES.map((etape, idx) => {
          const colonne = cartes.filter((c) => c.statut === etape.id);
          return (
            <section key={etape.id} aria-label={etape.nom} className="w-[290px] shrink-0 snap-start">
              <header className="mb-3">
                <p className="bandeau mb-2 flex items-center justify-between"><span>{etape.nom}</span><span>{colonne.length}</span></p>
                <div className="double-regle" aria-hidden />
              </header>
              <ul className="flex flex-col gap-3">
                {colonne.length === 0 ? <li><Didascalie>{DIDASCALIES.vide}</Didascalie></li> : null}
                {colonne.map((c, i) => {
                  const enRetard = c.date_prevue && c.date_prevue < aujourdhui && c.statut !== "publie";
                  return (
                    <li key={c.id} className="carte carte-blanche shadow-sticker flex flex-col gap-3 !p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <StickerFormat format={c.format} hauteur={26} rang={i + idx} />
                        {c.bloque ? <PastilleStatut statut={c.statut} bloque /> : null}
                      </div>
                      <Link href={`/sujets/${c.id}`} className="titre-carte !text-[17px] no-underline">{c.titre}</Link>
                      {c.bloque && c.motif_blocage ? <p className="bg-orange-tampon text-encre secondaire rounded-champ px-3 py-1">{c.motif_blocage}</p> : null}
                      <p className="secondaire discret">
                        {c.responsable ? (c.responsable.nom?.trim() || c.responsable.email.split("@")[0]) : "Sans responsable"}
                        {c.date_prevue ? <> · <span className={enRetard ? "surligne" : ""}>{formaterDate(c.date_prevue, { day: "numeric", month: "short" })}</span></> : null}
                      </p>
                      <div className="flex flex-wrap items-start gap-2">
                        {idx > 0 ? (
                          <BoutonAction action={deplacer} champs={{ id: c.id, vers: ETAPES[idx - 1].id }} className="btn-secondaire !min-h-9 !px-3" titre={`Revenir à « ${ETAPES[idx - 1].nom} »`}>
                            <ArrowLeft size={16} strokeWidth={2.4} aria-hidden />
                          </BoutonAction>
                        ) : null}
                        {idx < ETAPES.length - 1 ? (
                          <BoutonAction action={deplacer} champs={{ id: c.id, vers: ETAPES[idx + 1].id }} className={`${c.bloque ? "btn-secondaire" : "btn-primaire"} !min-h-9 !px-3 !text-[14px]`} titre={`Avancer vers « ${ETAPES[idx + 1].nom} »`}>
                            {ETAPES[idx + 1].nom} <ArrowRight size={16} strokeWidth={2.4} aria-hidden />
                          </BoutonAction>
                        ) : <span className="pastille pastille-menthe"><CircleCheck size={14} strokeWidth={2.4} aria-hidden className="mr-1" />Publié</span>}
                        <BoutonAction action={basculerBlocage} champs={{ id: c.id, bloque: String(!c.bloque) }} className="btn-secondaire !min-h-9 !px-3" titre={c.bloque ? "Débloquer" : "Marquer comme bloqué"}>
                          <Ban size={16} strokeWidth={2.4} aria-hidden />
                        </BoutonAction>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
