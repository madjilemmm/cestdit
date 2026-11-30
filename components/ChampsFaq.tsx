"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { proposerReponse } from "@/app/(app)/faq/actions";

type Valeurs = { id?: string; question?: string; reponse?: string; argumentaire?: string | null; a_eviter?: string | null; categorie?: string | null; sources?: { titre: string; url: string | null }[] };

/** Champs d'un élément de langage, avec un brouillon proposé par l'IA (à relire et sourcer). */
export function ChampsFaq({ v = {}, categories = [] }: { v?: Valeurs; categories?: string[] }) {
  const [question, setQuestion] = useState(v.question ?? "");
  const [reponse, setReponse] = useState(v.reponse ?? "");
  const [argumentaire, setArgumentaire] = useState(v.argumentaire ?? "");
  const [aEviter, setAEviter] = useState(v.a_eviter ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const sourcesTexte = (v.sources ?? []).map((s) => (s.url ? `${s.titre} | ${s.url}` : s.titre)).join("\n");
  const id = v.id ?? "n";

  return (
    <>
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <div>
        <label className="etiquette" htmlFor={`q-${id}`}>La question (comme on te la pose)</label>
        <textarea id={`q-${id}`} name="question" rows={2} required value={question} onChange={(e) => setQuestion(e.target.value)} className="champ" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button" className="btn-secondaire !min-h-11 lg:!min-h-10 !px-4 !text-[14px]" disabled={enCours}
          onClick={() => demarrer(async () => {
            setMessage(null);
            const r = await proposerReponse(question);
            if (r.erreur) { setMessage(r.erreur); return; }
            setReponse(r.reponse ?? ""); setArgumentaire(r.argumentaire ?? ""); setAEviter(r.a_eviter ?? "");
            setMessage("Brouillon de l'IA : relis-le, ajoute des sources, puis fais-le vérifier.");
          })}
        >
          <Sparkles size={16} strokeWidth={2.4} aria-hidden />{enCours ? "L'IA rédige…" : "Proposer une réponse avec l'IA"}
        </button>
        {message ? <span className="secondaire" aria-live="polite">{message}</span> : null}
      </div>
      <div>
        <label className="etiquette" htmlFor={`r-${id}`}>Ce qu&apos;on dit (court, prêt à répéter)</label>
        <textarea id={`r-${id}`} name="reponse" rows={3} required value={reponse} onChange={(e) => setReponse(e.target.value)} className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor={`a-${id}`}>Les faits et arguments derrière</label>
        <textarea id={`a-${id}`} name="argumentaire" rows={4} value={argumentaire} onChange={(e) => setArgumentaire(e.target.value)} className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor={`e-${id}`}>À éviter de dire</label>
        <textarea id={`e-${id}`} name="a_eviter" rows={3} value={aEviter} onChange={(e) => setAEviter(e.target.value)} className="champ" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiquette" htmlFor={`c-${id}`}>Catégorie</label>
          <input id={`c-${id}`} name="categorie" list={`cats-${id}`} defaultValue={v.categorie ?? ""} className="champ" placeholder="Le média, Le vote, Budget…" />
          <datalist id={`cats-${id}`}>{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div>
          <label className="etiquette" htmlFor={`s-${id}`}>Sources (une par ligne : Titre | https://lien)</label>
          <textarea id={`s-${id}`} name="sources" rows={3} defaultValue={sourcesTexte} className="champ" />
        </div>
      </div>
    </>
  );
}
