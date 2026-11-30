import type { Metadata } from "next";
import Link from "next/link";
import { Scale, TriangleAlert } from "lucide-react";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { Fenetre } from "@/components/ui/Fenetre";
import { FormulaireAction } from "@/components/ui/FormulaireAction";
import { couleurGraphique } from "@/lib/constantes";
import { lireParametres } from "@/lib/parametres";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { ajouterActeur, ajouterCamp, changerCamp, supprimerActeur } from "./actions";

export const metadata: Metadata = { title: "Baromètre de pluralisme" };

type Camp = { id: string; nom: string; ordre: number };
type Contenu = { id: string; titre: string; contenu_acteurs: { acteur: { id: string; nom: string; camp: Camp | null } | null }[] };

const MAX_POINTS = 80;

export default async function PagePluralisme() {
  await exigerProfil();
  const supabase = await createClient();
  const reglages = await lireParametres(supabase);
  const jours = reglages.pluralisme_jours;
  const depuis = new Date(Date.now() - jours * 86_400_000).toISOString();

  const [{ data: camps }, { data: acteurs }, { data }] = await Promise.all([
    supabase.from("camps").select("id, nom, ordre").order("ordre"),
    supabase.from("acteurs_politiques").select("id, nom, type, camp_id").order("nom"),
    supabase.from("sujets")
      .select("id, titre, contenu_acteurs(acteur:acteurs_politiques(id, nom, camp:camps(id, nom, ordre)))")
      .eq("statut", "publie").gte("modifie_le", depuis).order("modifie_le", { ascending: false }),
  ]);
  const listeCamps = (camps ?? []) as Camp[];
  const contenus = (data ?? []) as unknown as Contenu[];

  // Une « citation » = un parti ou une personnalité tagué dans un contenu publié.
  const parCamp = new Map<string, number>();
  let total = 0;
  for (const c of contenus) for (const t of c.contenu_acteurs) {
    const camp = t.acteur?.camp;
    if (!camp) continue;
    parCamp.set(camp.id, (parCamp.get(camp.id) ?? 0) + 1);
    total++;
  }
  const lignes = listeCamps.map((c, i) => ({ ...c, n: parCamp.get(c.id) ?? 0, pct: total ? Math.round(((parCamp.get(c.id) ?? 0) / total) * 100) : 0, couleur: couleurGraphique(i) }));

  const alertes: string[] = [];
  if (total >= reglages.pluralisme_min_mentions) {
    for (const l of lignes) {
      if (l.pct > reglages.pluralisme_seuil_haut) alertes.push(`« ${l.nom} » pèse ${l.pct} % des citations (seuil : ${reglages.pluralisme_seuil_haut} %). Pense à donner la parole à d'autres.`);
      else if (l.nom !== "Autres" && l.pct < reglages.pluralisme_seuil_bas) alertes.push(`« ${l.nom} » ne pèse que ${l.pct} % des citations (seuil : ${reglages.pluralisme_seuil_bas} %). Cherche des voix à citer.`);
    }
  }
  const nonTagues = contenus.filter((c) => c.contenu_acteurs.length === 0);

  return (
    <>
      <PageTitre bandeau="On compte" titre="Baromètre de pluralisme">
        Qui on cite, sur les {jours} derniers jours. Un point = une citation dans un contenu publié.
        Les couleurs tournent chaque semaine : aucune n&apos;appartient à un camp.
      </PageTitre>

      {alertes.length > 0 ? (
        <div role="alert" className="bg-orange-tampon text-encre rounded-carte mb-6 flex flex-col gap-1 px-5 py-4">
          <p className="texte-fort flex items-center gap-2"><TriangleAlert size={20} strokeWidth={2.4} aria-hidden />L&apos;équilibre mérite un coup d&apos;œil</p>
          {alertes.map((a) => <p key={a} className="corps-fort">{a}</p>)}
        </div>
      ) : null}

      <section className="bg-encre text-papier rounded-carte mb-8 p-6" aria-labelledby="t-bar">
        <h2 id="t-bar" className="titre-section mb-1">Répartition des citations</h2>
        <p className="secondaire text-gris-note mb-5">{total} citation{total > 1 ? "s" : ""} · {contenus.length} contenu{contenus.length > 1 ? "s" : ""} publié{contenus.length > 1 ? "s" : ""}</p>
        {total === 0 ? <p className="didascalie">{DIDASCALIES.vide}</p> : (
          <ul className="flex flex-col gap-4">
            {lignes.map((l) => (
              <li key={l.id}>
                <p className="corps-fort mb-2 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <span className="inline-block size-3 rounded-pastille" style={{ background: l.couleur }} aria-hidden />{l.nom}
                  </span>
                  <span>{l.n} · {l.pct} %</span>
                </p>
                <div className="flex flex-wrap items-center gap-1.5" role="img" aria-label={`${l.nom} : ${l.n} citations`}>
                  {Array.from({ length: Math.min(l.n, MAX_POINTS) }).map((_, k) => (
                    <span key={k} className="inline-block size-4 rounded-pastille" style={{ background: l.couleur }} />
                  ))}
                  {l.n > MAX_POINTS ? <span className="secondaire text-gris-note">+{l.n - MAX_POINTS}</span> : null}
                  {l.n === 0 ? <span className="inline-block size-4 rounded-pastille bg-encre-douce" aria-hidden /> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-8" aria-labelledby="t-tags">
        <h2 id="t-tags" className="titre-section mb-3">Contenus publiés</h2>
        {contenus.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie>
          <p className="secondaire discret mt-2">Dès qu&apos;un contenu passe en « Publié », tague ici ceux qu&apos;il cite (depuis sa fiche).</p></div> : (
          <ul className="flex flex-col gap-3">
            {contenus.map((c) => (
              <li key={c.id}>
                <Link href={`/sujets/${c.id}`} className="carte carte-blanche flex flex-wrap items-center justify-between gap-3 no-underline !p-5">
                  <span className="titre-carte">{c.titre}</span>
                  {c.contenu_acteurs.length === 0
                    ? <span className="pastille pastille-jaune">À tagguer</span>
                    : <span className="secondaire discret">{c.contenu_acteurs.map((t) => t.acteur?.nom).filter(Boolean).join(" · ")}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {nonTagues.length > 0 ? <p className="secondaire discret mt-3">{nonTagues.length} contenu{nonTagues.length > 1 ? "s" : ""} sans citation taguée : le baromètre ne les compte pas.</p> : null}
      </section>

      <section aria-labelledby="t-gerer">
        <h2 id="t-gerer" className="titre-section mb-3">Les partis et personnalités</h2>
        <div className="mb-4 flex flex-wrap gap-3">
          <Fenetre bouton="Ajouter un parti ou une personnalité" titre="Nouveau">
            <FormulaireAction action={ajouterActeur} envoyer="Ajouter">
              <div><label className="etiquette" htmlFor="nom">Nom</label><input id="nom" name="nom" required className="champ" /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="etiquette" htmlFor="type">Type</label>
                  <select id="type" name="type" className="champ"><option value="parti">Parti</option><option value="personnalite">Personnalité</option></select></div>
                <div><label className="etiquette" htmlFor="camp_id">Camp</label>
                  <select id="camp_id" name="camp_id" className="champ"><option value="">Sans camp</option>{listeCamps.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}</select></div>
              </div>
            </FormulaireAction>
          </Fenetre>
          <Fenetre variante="secondaire" bouton="Ajouter un camp" titre="Nouveau camp">
            <FormulaireAction action={ajouterCamp} envoyer="Ajouter">
              <div><label className="etiquette" htmlFor="nom-camp">Nom du camp</label><input id="nom-camp" name="nom" required className="champ" /></div>
              <p className="secondaire discret">Il se place tout à droite de l&apos;axe.</p>
            </FormulaireAction>
          </Fenetre>
        </div>
        <details className="carte carte-blanche">
          <summary className="titre-carte flex cursor-pointer items-center gap-2"><Scale size={20} strokeWidth={2.4} aria-hidden />Voir et classer ({(acteurs ?? []).length})</summary>
          <ul className="mt-4 flex flex-col gap-2">
            {(acteurs ?? []).map((a) => (
              <li key={a.id} className="border-trait-papier flex flex-wrap items-center justify-between gap-3 border-b-2 pb-2">
                <span className="corps-fort">{a.nom} <span className="secondaire discret">· {a.type === "parti" ? "parti" : "personnalité"}</span></span>
                <span className="flex flex-wrap items-center gap-2">
                  <form action={changerCamp} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <label className="sr-only" htmlFor={`camp-${a.id}`}>Camp de {a.nom}</label>
                    <select id={`camp-${a.id}`} name="camp_id" defaultValue={a.camp_id ?? ""} className="champ !min-h-9 !w-auto !py-1">
                      <option value="">Sans camp</option>{listeCamps.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
                    </select>
                    <button className="btn-secondaire !min-h-9 !px-3 !text-[14px]">Classer</button>
                  </form>
                  <form action={supprimerActeur}><input type="hidden" name="id" value={a.id} />
                    <button className="btn-secondaire !min-h-9 !px-3 !text-[14px]" aria-label={`Supprimer ${a.nom}`}>Supprimer</button></form>
                </span>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}
