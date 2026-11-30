/** Outils de texte pour comparer des titres et chercher des mots-clés (sans accents ni majuscules). */

const MOTS_VIDES = new Set(
  ("le la les un une des de du d l au aux et ou en dans sur sous pour par avec sans ce cet cette ces se sa son ses " +
    "qui que quoi dont est sont a ont etre avoir plus moins tres pas ne n y il elle ils elles on nous vous je tu " +
    "mais donc car si comme apres avant entre vers chez ainsi aussi tout tous toute toutes leur leurs son " +
    "direct video photos live info infos").split(" "),
);

/** minuscules, sans accents, tout ce qui n'est pas lettre/chiffre devient une espace. */
export function normaliser(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function jetons(titre: string): Set<string> {
  return new Set(
    normaliser(titre)
      .split(" ")
      .filter((m) => m.length >= 3 && !MOTS_VIDES.has(m)),
  );
}

/** Ressemblance entre deux ensembles de mots : 0 (rien en commun) à 1 (identiques). */
export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let commun = 0;
  for (const m of a) if (b.has(m)) commun++;
  return commun / (a.size + b.size - commun);
}

export function enCommun(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const m of a) if (b.has(m)) n++;
  return n;
}

/** Texte brut : enlève les balises HTML et les entités courantes. */
export function nettoyerHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

/** Retire les paramètres de suivi (utm_…) pour que deux liens identiques le soient vraiment. */
export function nettoyerLien(lien: string): string {
  try {
    const u = new URL(lien.trim());
    [...u.searchParams.keys()].forEach((k) => {
      if (/^(utm_|xtor|at_|fbclid|gclid|ns_)/i.test(k)) u.searchParams.delete(k);
    });
    u.hash = "";
    return u.toString();
  } catch {
    return lien.trim();
  }
}
