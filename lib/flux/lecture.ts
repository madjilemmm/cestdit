import Parser from "rss-parser";
import { nettoyerHtml, nettoyerLien, normaliser } from "./texte";

export type Source = { id: string; nom: string; url_flux: string };
export type Candidat = {
  source_id: string; titre: string; titre_normalise: string; resume: string | null;
  lien: string; image_url: string | null; publiee_le: string | null;
};

export const parser = new Parser({
  customFields: {
    item: [
      ["media:content", "mediaContent"],
      ["media:thumbnail", "mediaThumbnail"],
      ["content:encoded", "contentEncoded"],
    ],
  },
});

export const MAX_PAR_FLUX = 100;

/** Télécharge un flux en respectant son encodage déclaré (le Sénat publie en ISO-8859-15). */
export async function telecharger(url: string): Promise<string> {
  const rep = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; cestdit-reader)",
      accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  const octets = new Uint8Array(await rep.arrayBuffer());
  const entete = new TextDecoder("latin1").decode(octets.slice(0, 200));
  const encodage = /encoding=["']([^"']+)["']/i.exec(entete)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(encodage).decode(octets);
  } catch {
    return new TextDecoder("utf-8").decode(octets);
  }
}

export type ItemBrut = Parser.Item & {
  mediaContent?: { $?: { url?: string } };
  mediaThumbnail?: { $?: { url?: string } };
  contentEncoded?: string;
};

function trouverImage(it: ItemBrut): string | null {
  const candidates = [
    it.enclosure?.type?.startsWith("image") ? it.enclosure.url : undefined,
    it.mediaContent?.$?.url,
    it.mediaThumbnail?.$?.url,
    /<img[^>]+src=["']([^"']+)["']/i.exec(it.contentEncoded ?? it.content ?? "")?.[1],
  ];
  const url = candidates.find((u) => typeof u === "string" && /^https?:\/\//.test(u));
  return url ?? null;
}

export function versCandidat(src: Source, it: ItemBrut, limite: Date): Candidat | null {
  const titre = nettoyerHtml(it.title ?? "");
  const lien = it.link ? nettoyerLien(it.link) : "";
  if (!titre || !/^https?:\/\//.test(lien)) return null;

  const date = it.isoDate ? new Date(it.isoDate) : it.pubDate ? new Date(it.pubDate) : null;
  const publiee = date && !Number.isNaN(date.getTime()) ? date : null;
  if (publiee && publiee < limite) return null; // trop ancienne

  const brut = it.contentSnippet ?? it.summary ?? it.content ?? "";
  const resume = nettoyerHtml(brut).slice(0, 500) || null;

  return {
    source_id: src.id, titre, titre_normalise: normaliser(titre), resume, lien,
    image_url: trouverImage(it), publiee_le: publiee ? publiee.toISOString() : null,
  };
}

