import type { Metadata } from "next";
import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { PLATEFORMES, formaterDate, plateformePar } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterQuestion, changerStatutQuestion, questionEnSujet } from "./actions";
import { Bouton } from "@/components/ui/Bouton";

export const metadata: Metadata = { title: "Questions de l'audience" };

const ONGLETS = [{ id: "nouvelle", nom: "Nouvelles" }, { id: "traitee", nom: "Traitées" }, { id: "ecartee", nom: "Écartées" }];

export default async function PageAudience({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await exigerProfil();
  const p = await searchParams;
  const statut = ONGLETS.some((o) => o.id === p.statut) ? p.statut! : "nouvelle";
  const supabase = await createClient();
  const { data } = await supabase.from("questions_audience").select("*").eq("statut", statut).order("created_at", { ascending: false }).limit(200);
  const questions = data ?? [];
  return (
    <>
      <PageTitre titre="Questions de l'audience" action={
          <Fenetre bouton="Noter une question" titre="Nouvelle question">
          <FormulaireAction action={ajouterQuestion} envoyer="Ajouter">
            <div><label className="etiquette" htmlFor="texte">La question, telle qu&apos;elle est posée</label><textarea id="texte" name="texte" rows={3} required className="champ" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="etiquette" htmlFor="plateforme">Reçue sur</label>
                <select id="plateforme" name="plateforme" className="champ"><option value="">—</option>{PLATEFORMES.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select></div>
              <div><label className="etiquette" htmlFor="pseudo">Pseudo</label><input id="pseudo" name="pseudo" className="champ" placeholder="@…" /></div>
            </div>
            <div><label className="etiquette" htmlFor="lien">Lien du commentaire (facultatif)</label><input id="lien" name="lien" type="url" className="champ" /></div>
          </FormulaireAction>
        </Fenetre>
        }>
        Les questions reçues en commentaires et en messages.
      </PageTitre>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        
        {ONGLETS.map((o) => <Link key={o.id} href={`/audience?statut=${o.id}`} className="onglet" aria-current={statut === o.id ? "page" : undefined}>{o.nom}</Link>)}
      </div>
      {questions.length === 0 ? <div className="carte"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="flex flex-col gap-4">
          {questions.map((q) => (
            <li key={q.id} className="carte flex flex-col gap-3">
              <p className="citation-douce">«&nbsp;{q.texte}&nbsp;»</p>
              <p className="secondaire discret">
                {q.pseudo ? `${q.pseudo} · ` : ""}{plateformePar(q.plateforme)?.nom ? `${plateformePar(q.plateforme)?.nom} · ` : ""}{formaterDate(q.created_at)}
                {q.lien ? <> · <a href={q.lien} target="_blank" rel="noopener noreferrer" className="text-bleu-direct underline">Voir le commentaire</a></> : null}
              </p>
              <div className="flex flex-wrap gap-2">
                {q.sujet_id ? <Link href={`/sujets/${q.sujet_id}`} className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Voir le sujet</Link> : (
                  <form action={questionEnSujet}><input type="hidden" name="id" value={q.id} />
                    <Bouton className="btn-primaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Transformer en sujet</Bouton></form>
                )}
                {statut !== "traitee" && !q.sujet_id ? <form action={changerStatutQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="statut" value="traitee" /><Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Marquer traitée</Bouton></form> : null}
                {statut !== "ecartee" ? <form action={changerStatutQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="statut" value="ecartee" /><Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Écarter</Bouton></form> : null}
                {statut !== "nouvelle" ? <form action={changerStatutQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="statut" value="nouvelle" /><Bouton className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]">Remettre en nouvelles</Bouton></form> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
