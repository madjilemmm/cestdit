type C = { id?: string; nom?: string; type?: string; organisation?: string | null; fonction?: string | null; email?: string | null; telephone?: string | null; tags?: string[]; notes?: string | null };

export const TYPES_CONTACT = [
  { id: "elu", nom: "Élu·e" }, { id: "expert", nom: "Expert·e" }, { id: "journaliste", nom: "Journaliste" },
  { id: "partenaire", nom: "Partenaire" }, { id: "autre", nom: "Autre" },
];

export function ChampsContact({ c = {} }: { c?: C }) {
  return (
    <>
      {c.id ? <input type="hidden" name="id" value={c.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="etiquette" htmlFor={`nom-${c.id ?? "n"}`}>Nom</label><input id={`nom-${c.id ?? "n"}`} name="nom" required defaultValue={c.nom} className="champ" /></div>
        <div><label className="etiquette" htmlFor={`type-${c.id ?? "n"}`}>Type</label>
          <select id={`type-${c.id ?? "n"}`} name="type" defaultValue={c.type ?? "autre"} className="champ">{TYPES_CONTACT.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}</select></div>
        <div><label className="etiquette" htmlFor={`org-${c.id ?? "n"}`}>Organisation</label><input id={`org-${c.id ?? "n"}`} name="organisation" defaultValue={c.organisation ?? ""} className="champ" /></div>
        <div><label className="etiquette" htmlFor={`fct-${c.id ?? "n"}`}>Fonction</label><input id={`fct-${c.id ?? "n"}`} name="fonction" defaultValue={c.fonction ?? ""} className="champ" /></div>
        <div><label className="etiquette" htmlFor={`mail-${c.id ?? "n"}`}>Email</label><input id={`mail-${c.id ?? "n"}`} name="email" type="email" defaultValue={c.email ?? ""} className="champ" /></div>
        <div><label className="etiquette" htmlFor={`tel-${c.id ?? "n"}`}>Téléphone</label><input id={`tel-${c.id ?? "n"}`} name="telephone" defaultValue={c.telephone ?? ""} className="champ" /></div>
      </div>
      <div><label className="etiquette" htmlFor={`tags-${c.id ?? "n"}`}>Tags (séparés par des virgules)</label><input id={`tags-${c.id ?? "n"}`} name="tags" defaultValue={(c.tags ?? []).join(", ")} className="champ" placeholder="logement, budget, europe" /></div>
      <div><label className="etiquette" htmlFor={`notes-${c.id ?? "n"}`}>Notes</label><textarea id={`notes-${c.id ?? "n"}`} name="notes" rows={3} defaultValue={c.notes ?? ""} className="champ" /></div>
    </>
  );
}
