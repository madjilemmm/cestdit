import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { rafraichirFlux } from "@/lib/flux/refresh";
import { analyserEnAttente } from "@/lib/ia/pluralisme";

// Sur l'offre gratuite de Vercel, une fonction peut durer jusqu'à 60 s.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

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
 */
export async function POST(request: NextRequest) {
  const entete = request.headers.get("authorization");
  const jeton = entete?.startsWith("Bearer ") ? entete.slice(7) : null;
  if (!secretValide(jeton)) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }
  try {
    const flux = await rafraichirFlux();
    // Le même passage du cron analyse aussi l'équilibre des sujets traités (quelques-uns à la fois : quota gratuit).
    const pluralisme = await analyserEnAttente(4).catch((e) => ({ analyses: 0, erreurs: [String(e?.message ?? e)] }));
    return NextResponse.json({ ...flux, pluralisme });
  } catch (e) {
    console.error("flux/refresh", e);
    return NextResponse.json({ erreur: "Le rafraîchissement a échoué." }, { status: 500 });
  }
}
