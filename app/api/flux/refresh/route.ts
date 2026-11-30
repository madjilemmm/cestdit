import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { rafraichirFlux } from "@/lib/flux/refresh";
import { genererIdees, heureParis } from "@/lib/ia/idees";
import { analyserEnAttente } from "@/lib/ia/pluralisme";
import { rafraichirTendances } from "@/lib/veille/refresh";

// Sur l'offre gratuite de Vercel, une fonction peut durer jusqu'à 60 s.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const BUDGET_MS = 52_000;

function secretValide(recu: string | null): boolean {
  const attendu = process.env.CRON_SECRET;
  if (!attendu || attendu.length < 16 || !recu) return false;
  const a = Buffer.from(recu);
  const b = Buffer.from(attendu);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Appelée toutes les 30 min par GitHub Actions (voir .github/workflows/flux.yml).
 * Pas de session ici : la protection, c'est le secret partagé (CRON_SECRET).
 *
 * À chaque passage : les dépêches. Puis, selon le temps qu'il reste (limite gratuite de 60 s) :
 *   1. les tendances des réseaux (au plus une fois toutes les 90 min),
 *   2. les idées du jour (une fois par jour, dès 6 h à Paris),
 *   3. l'analyse du pluralisme de quelques sujets.
 */
export async function POST(request: NextRequest) {
  const entete = request.headers.get("authorization");
  const jeton = entete?.startsWith("Bearer ") ? entete.slice(7) : null;
  if (!secretValide(jeton)) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }
  const debut = Date.now();
  const reste = () => BUDGET_MS - (Date.now() - debut);
  const essayer = async <T,>(nom: string, minimum: number, f: () => Promise<T>): Promise<T | { ignore: string }> => {
    if (reste() < minimum) return { ignore: "pas assez de temps ce coup-ci" };
    try { return await f(); } catch (e) { console.error(nom, e); return { ignore: `erreur : ${String((e as Error)?.message ?? e).slice(0, 120)}` }; }
  };

  try {
    const flux = await rafraichirFlux();
    const tendances = await essayer("tendances", 15_000, () => rafraichirTendances());
    const idees = heureParis() >= 6 ? await essayer("idees", 20_000, () => genererIdees(false)) : { ignore: "avant 6 h" };
    const pluralisme = await essayer("pluralisme", 12_000, () => analyserEnAttente(reste() > 30_000 ? 4 : 2));
    return NextResponse.json({ ...flux, tendances, idees, pluralisme, duree_totale_ms: Date.now() - debut });
  } catch (e) {
    console.error("flux/refresh", e);
    return NextResponse.json({ erreur: "Le rafraîchissement a échoué." }, { status: 500 });
  }
}
