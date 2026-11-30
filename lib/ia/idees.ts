import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { FORMATS, IDS_FORMATS } from "@/lib/constantes";
import { jetons, nettoyerHtml } from "@/lib/flux/texte";
import { memeSujet } from "@/lib/flux/score";
import { fusionner, type Tendance } from "@/lib/veille/fusion";
import type { MotCle } from "@/lib/flux/score";
import { demanderJSON, ErreurIA, iaConfiguree } from "./client";

const jourParis = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d);
export const heureParis = () => Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date()));

type Idee = { titre: string; angle: string | null; format: string | null; pourquoi: string | null; urgence: "aujourdhui" | "semaine"; sources: { titre: string; url: string }[] };

const SYSTEME = `Tu es rédacteur·rice en chef adjoint·e de « C'est dit. », un média d'information politique pluraliste et indépendant, pour les 16-30 ans (Instagram, TikTok, YouTube).
Chaque matin, tu proposes 6 idées de sujets à l'équipe, d'après ce qui est tendance et ce qui peut bien marcher.

Critères (dans cet ordre) :
1. Un lien clair avec la vie des 16-30 ans (études, logement, emploi, climat, vote, droits, réseaux, argent, santé mentale, Europe et monde quand ça les touche).
2. Une actualité fraîche (les dépêches et tendances fournies) ou une date à venir (l'agenda fourni).
3. Du potentiel sur les réseaux : une question qui interpelle, un chiffre, un « vrai ou faux », un décryptage utile. Appuie-toi sur les formats qui marchent le mieux chez nous si on te les donne.
4. Le pluralisme : angle factuel, plusieurs points de vue, aucun qualificatif sur un camp politique, jamais partisan.
5. Pas de doublon avec les sujets déjà en cours (liste fournie). Pas de people ni de sport sans enjeu politique ou de société.
Varie les formats. Mets au moins une idée « monde-dit. » si l'actu internationale s'y prête.

Réponds UNIQUEMENT par un objet JSON :
{"idees":[{"titre":"90 caractères max, formulé comme un sujet clair","angle":"1 à 2 phrases : l'angle, et pourquoi ça touche les jeunes","format":"un identifiant de la liste des formats","pourquoi":"1 phrase : le signal précis (tendance, dépêche, date) qui justifie de le faire maintenant","urgence":"aujourdhui" ou "semaine","depeches":[numéros des dépêches fournies sur lesquelles l'idée s'appuie]}]}`;

type Contexte = {
  depeches: { id: string; titre: string; media: string; nb: number; score: number; lien: string; format: string | null }[];
  tendances: string[];
  agenda: string[];
  encours: string[];
  formatsQuiMarchent: string[];
};

async function rassemblerContexte(): Promise<Contexte> {
  const db = createAdminClient();
  const il36h = new Date(Date.now() - 36 * 3_600_000).toISOString();
  const [{ data: dep }, { data: tend }, { data: agenda }, { data: sujets }, { data: stats }, { data: mots }] = await Promise.all([
    db.from("depeches").select("id, titre, lien, score, nb_sources, format_suggere, sources_flux(nom)").in("statut", ["nouvelle", "veille"]).gte("publiee_le", il36h).order("score", { ascending: false }).limit(25),
    db.from("tendances").select("id, plateforme, libelle, url, detail, rang, volume, origine").eq("jour", jourParis()).limit(120),
    db.from("agenda").select("titre, date_debut").gte("date_debut", new Date().toISOString()).lte("date_debut", new Date(Date.now() + 7 * 86_400_000).toISOString()).order("date_debut").limit(8),
    db.from("sujets").select("titre").order("created_at", { ascending: false }).limit(25),
    db.from("stats_hebdo").select("format, vues, semaine").not("format", "is", null).gte("semaine", new Date(Date.now() - 28 * 86_400_000).toISOString().slice(0, 10)),
    db.from("mots_cles").select("mot, categorie, poids, format, actif"),
  ]);

  const groupes = fusionner(((tend ?? []) as unknown as Tendance[]), (mots ?? []) as MotCle[]).filter((g) => g.themes.length > 0 || g.plateformes.length > 1).slice(0, 12);
  const parFormat = new Map<string, number>();
  for (const s of stats ?? []) parFormat.set(s.format as string, (parFormat.get(s.format as string) ?? 0) + Number(s.vues));
  const meilleurs = [...parFormat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f, v]) => `${FORMATS.find((x) => x.id === f)?.nom ?? f} (${new Intl.NumberFormat("fr-FR").format(v)} vues sur 4 semaines)`);

  return {
    depeches: ((dep ?? []) as unknown as { id: string; titre: string; lien: string; score: number; nb_sources: number; format_suggere: string | null; sources_flux: { nom: string } | null }[])
      .map((d) => ({ id: d.id, titre: nettoyerHtml(d.titre), media: d.sources_flux?.nom ?? "", nb: d.nb_sources, score: Math.round(d.score), lien: d.lien, format: d.format_suggere })),
    tendances: groupes.map((g) => `${g.libelle}${g.detail ? ` — ${g.detail}` : ""} [${g.plateformes.join(" + ")}]`),
    agenda: (agenda ?? []).map((a) => `${new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date(a.date_debut as string))} : ${a.titre}`),
    encours: (sujets ?? []).map((s) => s.titre as string),
    formatsQuiMarchent: meilleurs,
  };
}

/** Sans IA : les dépêches les plus reprises, une idée par sujet distinct. */
function ideesSimples(c: Contexte): Idee[] {
  const idees: Idee[] = [];
  const dejaVus: Set<string>[] = [];
  const triees = [...c.depeches].sort((a, b) => b.nb - a.nb || b.score - a.score);
  for (const d of triees) {
    const j = jetons(d.titre);
    if (dejaVus.some((v) => memeSujet(v, j))) continue;
    dejaVus.push(j);
    idees.push({
      titre: d.titre.slice(0, 120), angle: null, format: d.format,
      pourquoi: d.nb > 1 ? `${d.nb} médias en parlent (${d.media}…).` : `Dans l'actu : ${d.media}.`,
      urgence: "aujourdhui", sources: [{ titre: `${d.media} — ${d.titre}`, url: d.lien }],
    });
    if (idees.length >= 5) break;
  }
  if (c.agenda[0]) idees.push({ titre: `À venir : ${c.agenda[0]}`, angle: "Expliquer l'enjeu avant la date.", format: "cestdit", pourquoi: "Date à venir dans l'agenda.", urgence: "semaine", sources: [] });
  return idees;
}

export type ResultatIdees = { n: number; methode: "ia" | "regles"; deja?: boolean; erreur?: string };

/**
 * Propose les idées du jour. Une seule fois par jour (`force` pour recommencer à la main).
 * Avec la clé IA : idées rédigées d'après dépêches, tendances, agenda et formats qui marchent.
 * Sans clé (ou si l'IA est indisponible) : idées simples tirées des dépêches les plus reprises.
 */
export async function genererIdees(force = false): Promise<ResultatIdees> {
  const db = createAdminClient();
  const jour = jourParis();
  if (!force) {
    const { count } = await db.from("idees_ia").select("id", { count: "exact", head: true }).eq("jour", jour);
    if ((count ?? 0) > 0) return { n: 0, methode: "ia", deja: true };
  }
  const c = await rassemblerContexte();
  if (c.depeches.length === 0 && c.tendances.length === 0) return { n: 0, methode: "regles", erreur: "Pas encore d'actualité à analyser : clique d'abord sur « Actualiser » dans Actus du jour." };

  let idees: Idee[] = [];
  let methode: "ia" | "regles" = "regles";
  let erreur: string | undefined;

  if (iaConfiguree()) {
    try {
      const formats = FORMATS.map((f) => `- ${f.id} : ${f.nom} (${f.sens})`).join("\n");
      const message = [
        `DATE : ${new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full" }).format(new Date())}`,
        `FORMATS DISPONIBLES :\n${formats}`,
        c.formatsQuiMarchent.length ? `FORMATS QUI MARCHENT LE MIEUX CHEZ NOUS :\n${c.formatsQuiMarchent.join("\n")}` : "",
        `DÉPÊCHES DES DERNIÈRES 36 H (numérotées, avec le nombre de médias qui en parlent) :\n${c.depeches.map((d, i) => `${i + 1}. ${d.titre} [${d.media}, ${d.nb} média(s)]`).join("\n") || "(aucune)"}`,
        `TENDANCES SUR LES RÉSEAUX ET LES RECHERCHES (celles qui touchent nos thèmes) :\n${c.tendances.join("\n") || "(aucune)"}`,
        `AGENDA POLITIQUE DES 7 PROCHAINS JOURS :\n${c.agenda.join("\n") || "(rien)"}`,
        `SUJETS DÉJÀ EN COURS (à ne pas refaire) :\n${c.encours.join("\n") || "(aucun)"}`,
      ].filter(Boolean).join("\n\n");
      const { json } = await demanderJSON(SYSTEME, message, { maxTokens: 1800 });
      const brut = (json as { idees?: unknown }).idees;
      if (!Array.isArray(brut)) throw new ErreurIA("L'IA a répondu dans un format inattendu.", "reponse");
      idees = brut.slice(0, 8).map((x) => {
        const r = x as Record<string, unknown>;
        const nums = (Array.isArray(r.depeches) ? r.depeches : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= c.depeches.length);
        const f = String(r.format ?? "");
        return {
          titre: String(r.titre ?? "").trim().slice(0, 140),
          angle: String(r.angle ?? "").trim().slice(0, 400) || null,
          format: IDS_FORMATS.includes(f) ? f : null,
          pourquoi: String(r.pourquoi ?? "").trim().slice(0, 300) || null,
          urgence: r.urgence === "aujourdhui" ? "aujourdhui" : "semaine",
          sources: [...new Set(nums)].slice(0, 3).map((n) => ({ titre: `${c.depeches[n - 1].media} — ${c.depeches[n - 1].titre}`, url: c.depeches[n - 1].lien })),
        } satisfies Idee;
      }).filter((i) => i.titre.length > 8);
      if (idees.length === 0) throw new ErreurIA("L'IA n'a proposé aucune idée utilisable.", "reponse");
      methode = "ia";
    } catch (e) {
      erreur = e instanceof ErreurIA ? e.message : "L'IA n'a pas pu répondre.";
      idees = [];
    }
  }
  if (idees.length === 0) { idees = ideesSimples(c); methode = "regles"; }
  if (idees.length === 0) return { n: 0, methode, erreur: erreur ?? "Rien à proposer pour l'instant." };

  if (force) await db.from("idees_ia").delete().eq("jour", jour).eq("statut", "proposee");
  const { error } = await db.from("idees_ia").insert(idees.map((i) => ({ jour, titre: i.titre, angle: i.angle, format: i.format, pourquoi: i.pourquoi, urgence: i.urgence, sources: i.sources, methode })));
  if (error) { console.error("idees insert", error.message); return { n: 0, methode, erreur: "Enregistrement impossible." }; }
  return { n: idees.length, methode, erreur };
}
