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
      <PageTitre bandeau="Le dernier mot, c'est toi" titre="Questions de l'audience">
        Les questions reçues en commentaires et en messages. Une bonne question peut devenir un sujet.
      </PageTitre>
      <div className="mb-6 flex flex-wrap items-center gap-3">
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
        {ONGLETS.map((o) => <Link key={o.id} href={`/audience?statut=${o.id}`} className={`pastille !min-h-9 !px-4 !text-[14px] ${statut === o.id ? "pastille-encre" : ""}`}>{o.nom}</Link>)}
      </div>
      {questions.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="flex flex-col gap-4">
          {questions.map((q) => (
            <li key={q.id} className="carte carte-blanche flex flex-col gap-3">
              <p className="citation">«&nbsp;{q.texte}&nbsp;»</p>
              <p className="secondaire discret">
                {q.pseudo ? `${q.pseudo} · ` : ""}{plateformePar(q.plateforme)?.nom ? `${plateformePar(q.plateforme)?.nom} · ` : ""}{formaterDate(q.created_at)}
                {q.lien ? <> · <a href={q.lien} target="_blank" rel="noopener noreferrer" className="text-bleu-direct underline">Voir le commentaire</a></> : null}
              </p>
              <div className="flex flex-wrap gap-2">
                {q.sujet_id ? <Link href={`/sujets/${q.sujet_id}`} className="btn-secondaire !min-h-10 !px-4 !text-[14px]">Voir le sujet</Link> : (
                  <form action={questionEnSujet}><input type="hidden" name="id" value={q.id} />
                    <button className="btn-primaire !min-h-10 !px-4 !text-[14px]"><Lightbulb size={16} strokeWidth={2.4} aria-hidden />Transformer en sujet</button></form>
                )}
                {statut !== "traitee" && !q.sujet_id ? <form action={changerStatutQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="statut" value="traitee" /><button className="btn-secondaire !min-h-10 !px-4 !text-[14px]">Marquer traitée</button></form> : null}
                {statut !== "ecartee" ? <form action={changerStatutQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="statut" value="ecartee" /><button className="btn-secondaire !min-h-10 !px-4 !text-[14px]">Écarter</button></form> : null}
                {statut !== "nouvelle" ? <form action={changerStatutQuestion}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="statut" value="nouvelle" /><button className="btn-secondaire !min-h-10 !px-4 !text-[14px]">Remettre en nouvelles</button></form> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
