import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Pages ouvertes sans connexion (tout le reste exige une session). */
const PAGES_PUBLIQUES = ["/login", "/mot-de-passe-oublie", "/auth/confirm"];

/**
 * API appelées par une machine, sans session : elles se protègent elles-mêmes
 * avec un secret (voir /api/flux/refresh).
 */
const API_AVEC_SECRET = ["/api/flux/refresh"];

import { ressembleAUnProjetSupabase, SUPABASE_ANON_KEY, SUPABASE_URL, SUPABASE_URL_BRUTE } from "./config";

/** Réponse claire (et fermée) quand le site est mal configuré, au lieu d'un plantage opaque. */
function configurationIncomplete(manquantes: string[]) {
  return new NextResponse(
    `Site mal configuré : variable(s) manquante(s) sur l'hébergeur : ${manquantes.join(", ")}.\n` +
      "Ajoute-les (Vercel > Settings > Environment Variables) puis redéploie.",
    { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
  );
}

export async function updateSession(request: NextRequest) {
  const manquantes = [
    ...(SUPABASE_URL_BRUTE ? [] : ["NEXT_PUBLIC_SUPABASE_URL"]),
    ...(SUPABASE_ANON_KEY ? [] : ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]),
  ];
  if (manquantes.length > 0) return configurationIncomplete(manquantes);

  if (!SUPABASE_URL || !ressembleAUnProjetSupabase(SUPABASE_URL)) {
    return new NextResponse(
      "NEXT_PUBLIC_SUPABASE_URL n'est pas une adresse valide.\n" +
        "Elle doit ressembler à https://abcdefgh.supabase.co (avec https://, sans guillemets ni espace).\n" +
        "Corrige-la sur Vercel (Settings > Environment Variables) puis redéploie.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    SUPABASE_URL!,
    SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // getUser() vérifie le jeton auprès de Supabase (pas seulement le cookie).
  // getClaims vérifie la signature du jeton en local (rapide) quand le projet utilise des clés asymétriques,
  // et interroge Supabase sinon. Si rien ne répond, on considère la personne comme non connectée (accès fermé).
  let user: object | null = null;
  try {
    const { data } = await supabase.auth.getClaims();
    user = data?.claims ?? null;
  } catch {
    user = null;
  }

  const { pathname } = request.nextUrl;
  const estApi = pathname.startsWith("/api/");

  if (API_AVEC_SECRET.includes(pathname)) return response;

  if (!user) {
    if (PAGES_PUBLIQUES.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      return response;
    }
    if (estApi) {
      return NextResponse.json({ erreur: "Connexion requise." }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Déjà connecté·e : inutile de revoir l'écran de connexion.
  if (pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
