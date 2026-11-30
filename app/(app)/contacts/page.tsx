import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { ChampsContact, TYPES_CONTACT } from "@/components/ChampsContact";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterContact, majContact, supprimerContact } from "./actions";

export const metadata: Metadata = { title: "Contacts" };

export default async function PageContacts({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; tag?: string }> }) {
  await exigerProfil();
  const p = await searchParams;
  const supabase = await createClient();
  const q = (p.q ?? "").replace(/[,()%*\\"]/g, " ").trim();
  let req = supabase.from("contacts").select("*");
  if (p.type) req = req.eq("type", p.type);
  if (p.tag) req = req.contains("tags", [p.tag.toLowerCase()]);
  if (q) req = req.or(`nom.ilike.%${q}%,organisation.ilike.%${q}%,fonction.ilike.%${q}%,notes.ilike.%${q}%`);
  const { data } = await req.order("nom").limit(300);
  const contacts = data ?? [];
  const { data: tousTags } = await supabase.from("contacts").select("tags");
  const tags = [...new Set((tousTags ?? []).flatMap((c) => (c.tags as string[]) ?? []))].sort();

  return (
    <>
      <PageTitre bandeau="Le carnet d'adresses" titre="Contacts">
        Élus, experts, journalistes, partenaires. Garde ici qui peut répondre à quoi.
      </PageTitre>
      <div className="mb-5">
        <Fenetre bouton="Ajouter un contact" titre="Nouveau contact" large>
          <FormulaireAction action={ajouterContact} envoyer="Ajouter"><ChampsContact /></FormulaireAction>
        </Fenetre>
      </div>
      <form method="get" className="carte carte-blanche mb-6 grid gap-3 !p-4 sm:grid-cols-4">
        <div className="sm:col-span-2"><label className="etiquette" htmlFor="q">Recherche</label><input id="q" name="q" defaultValue={p.q ?? ""} className="champ" /></div>
        <div><label className="etiquette" htmlFor="type">Type</label>
          <select id="type" name="type" defaultValue={p.type ?? ""} className="champ"><option value="">Tous</option>{TYPES_CONTACT.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}</select></div>
        <div><label className="etiquette" htmlFor="tag">Tag</label>
          <select id="tag" name="tag" defaultValue={p.tag ?? ""} className="champ"><option value="">Tous</option>{tags.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="flex gap-2 sm:col-span-4"><button className="btn-primaire">Filtrer</button><Link href="/contacts" className="btn-secondaire">Réinitialiser</Link></div>
      </form>
      {contacts.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {contacts.map((c) => (
            <li key={c.id} className="carte carte-blanche flex flex-col gap-2">
              <p className="bandeau">{TYPES_CONTACT.find((t) => t.id === c.type)?.nom}</p>
              <h2 className="titre-carte">{c.nom}</h2>
              <p className="corps discret">{[c.fonction, c.organisation].filter(Boolean).join(" · ")}</p>
              <p className="corps-fort flex flex-wrap gap-4">
                {c.email ? <a href={`mailto:${c.email}`} className="text-bleu-direct inline-flex items-center gap-1 underline"><Mail size={16} strokeWidth={2.4} aria-hidden />{c.email}</a> : null}
                {c.telephone ? <a href={`tel:${c.telephone}`} className="text-bleu-direct inline-flex items-center gap-1 underline"><Phone size={16} strokeWidth={2.4} aria-hidden />{c.telephone}</a> : null}
              </p>
              {(c.tags as string[]).length > 0 ? <p className="flex flex-wrap gap-2">{(c.tags as string[]).map((t) => <Link key={t} href={`/contacts?tag=${encodeURIComponent(t)}`} className="pastille no-underline">{t}</Link>)}</p> : null}
              {c.notes ? <p className="secondaire discret">{c.notes}</p> : null}
              <div className="mt-2 flex flex-wrap gap-2">
                <Fenetre variante="secondaire" bouton="Modifier" titre={c.nom} large>
                  <FormulaireAction action={majContact} reinitialiser={false}><ChampsContact c={c} /></FormulaireAction>
                </Fenetre>
                <form action={supprimerContact}><input type="hidden" name="id" value={c.id} /><button className="btn-secondaire">Supprimer</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
