import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { lireFediverse, lireGoogleTrends, type TendanceBrute } from "./sources";

/** Instances francophones lues par défaut (modifiable : VEILLE_INSTANCES_MASTODON="piaille.fr,mamot.fr"). */
const INSTANCES = () => (process.env.VEILLE_INSTANCES_MASTODON?.split(",").map((s) => s.trim()).filter(Boolean) ?? ["piaille.fr", "mamot.fr"]);

const jourParis = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());

export type ResultatTendances = { enregistrees: number; sources: { nom: string; ok: boolean; n: number; erreur?: string }[]; ignore?: boolean };

/**
 * Lit les tendances et les enregistre. `force: false` : on ne relit pas si la dernière lecture a moins de 90 minutes
 * (le cron passe toutes les 30 minutes, inutile de solliciter les plateformes à chaque fois).
 */
export async function rafraichirTendances(force = false): Promise<ResultatTendances> {
  const db = createAdminClient();
  if (!force) {
    const { data } = await db.from("tendances").select("recupere_le").eq("origine", "auto").order("recupere_le", { ascending: false }).limit(1).maybeSingle();
    if (data && Date.now() - new Date(data.recupere_le as string).getTime() < 90 * 60_000) return { enregistrees: 0, sources: [], ignore: true };
  }

  const lectures = await Promise.all([
    lireGoogleTrends().then((r) => ({ nom: "Google Trends", r, e: null as string | null })).catch((e) => ({ nom: "Google Trends", r: [] as TendanceBrute[], e: String(e?.message ?? e) })),
    lireFediverse(INSTANCES()).then((r) => ({ nom: "Fediverse francophone", r, e: null as string | null })).catch((e) => ({ nom: "Fediverse francophone", r: [] as TendanceBrute[], e: String(e?.message ?? e) })),
  ]);

  const jour = jourParis();
  let enregistrees = 0;
  for (const l of lectures) {
    if (l.r.length === 0) continue;
    const lignes = l.r.map((t) => ({
      plateforme: t.plateforme, libelle: t.libelle, url: t.url, detail: t.detail, rang: t.rang, volume: t.volume,
      origine: "auto", jour, recupere_le: new Date().toISOString(),
    }));
    const { error } = await db.from("tendances").upsert(lignes, { onConflict: "plateforme,libelle,jour" });
    if (!error) enregistrees += lignes.length; else l.e = error.message;
  }

  // Ménage : on garde 7 jours d'historique.
  await db.from("tendances").delete().lt("jour", new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10)).eq("origine", "auto");

  return { enregistrees, sources: lectures.map((l) => ({ nom: l.nom, ok: !l.e && l.r.length > 0, n: l.r.length, erreur: l.e ?? (l.r.length === 0 ? "aucune donnée" : undefined) })) };
}
