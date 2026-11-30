import Parser from "rss-parser";
import { nettoyerHtml } from "../flux/texte";

/** Une tendance lue sur une plateforme (avant enregistrement). */
export type TendanceBrute = {
  plateforme: "google" | "fediverse";
  libelle: string;
  url: string | null;
  detail: string | null;
  rang: number;
  volume: string | null;
  /** Poids pour classer entre plateformes (0 à 100). */
  poids: number;
};

const UA = "Mozilla/5.0 (compatible; cestdit-reader)";
const parser = new Parser({
  customFields: { item: [["ht:approx_traffic", "trafic"], ["ht:news_item", "actus", { keepArray: true }]] },
});

async function lire(url: string, accept = "application/json"): Promise<string> {
  const rep = await fetch(url, { headers: { "user-agent": UA, accept }, signal: AbortSignal.timeout(15_000), cache: "no-store", redirect: "follow" });
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  return rep.text();
}

/** Google Trends France : ce que les gens cherchent en ce moment (flux officiel, gratuit). */
export async function lireGoogleTrends(): Promise<TendanceBrute[]> {
  const flux = await parser.parseString(await lire("https://trends.google.com/trending/rss?geo=FR", "application/xml"));
  type Item = Parser.Item & { trafic?: string; actus?: Record<string, string[]>[] };
  const items = (flux.items as Item[]).slice(0, 25);
  return items.map((it, i) => {
    const actu = it.actus?.[0];
    const titreActu = actu?.["ht:news_item_title"]?.[0];
    const source = actu?.["ht:news_item_source"]?.[0];
    return {
      plateforme: "google" as const,
      libelle: nettoyerHtml(it.title ?? "").slice(0, 120),
      url: actu?.["ht:news_item_url"]?.[0] ?? null,
      detail: titreActu ? `${nettoyerHtml(titreActu)}${source ? ` (${source})` : ""}`.slice(0, 300) : null,
      rang: i + 1,
      volume: it.trafic ? `${it.trafic} recherches` : null,
      poids: Math.round(100 * (1 - i / items.length)),
    };
  }).filter((t) => t.libelle);
}

type TagMasto = { name: string; history?: { uses: string; accounts: string }[] };
type LienMasto = { url: string; title: string; description?: string; provider_name?: string; history?: { uses: string; accounts: string }[] };
const somme = (h?: { uses: string }[]) => (h ?? []).slice(0, 2).reduce((t, j) => t + Number(j.uses || 0), 0);

/**
 * Fediverse francophone (Mastodon) : hashtags et articles les plus partagés sur des instances françaises.
 * Public, sans clé. Plusieurs instances = plus de signal ; une instance en panne n'empêche pas les autres.
 */
export async function lireFediverse(instances: string[]): Promise<TendanceBrute[]> {
  const tags = new Map<string, { n: number; nom: string; url: string }>();
  const liens = new Map<string, { n: number; titre: string; detail: string | null; url: string }>();
  await Promise.all(instances.map(async (hote) => {
    try {
      const [t, l] = await Promise.all([
        lire(`https://${hote}/api/v1/trends/tags?limit=20`).then((x) => JSON.parse(x) as TagMasto[]).catch(() => [] as TagMasto[]),
        lire(`https://${hote}/api/v1/trends/links?limit=15`).then((x) => JSON.parse(x) as LienMasto[]).catch(() => [] as LienMasto[]),
      ]);
      for (const x of t) { const k = x.name.toLowerCase(); const c = tags.get(k) ?? { n: 0, nom: x.name, url: `https://${hote}/tags/${x.name}` }; c.n += somme(x.history); tags.set(k, c); }
      for (const x of l) { const c = liens.get(x.url) ?? { n: 0, titre: x.title, detail: x.provider_name ? `${x.provider_name}` : null, url: x.url }; c.n += somme(x.history); liens.set(x.url, c); }
    } catch { /* instance indisponible : on passe */ }
  }));
  const tagsTries = [...tags.values()].filter((t) => t.n > 0).sort((a, b) => b.n - a.n).slice(0, 15);
  const liensTries = [...liens.values()].filter((t) => t.n > 0).sort((a, b) => b.n - a.n).slice(0, 12);
  return [
    ...tagsTries.map((t, i) => ({ plateforme: "fediverse" as const, libelle: `#${t.nom}`, url: t.url, detail: null, rang: i + 1, volume: `${t.n} messages`, poids: Math.round(100 * (1 - i / Math.max(1, tagsTries.length))) })),
    ...liensTries.map((t, i) => ({ plateforme: "fediverse" as const, libelle: t.titre.slice(0, 140), url: t.url, detail: t.detail, rang: i + 1, volume: `${t.n} partages`, poids: Math.round(100 * (1 - i / Math.max(1, liensTries.length))) })),
  ];
}
