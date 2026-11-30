import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Pages ouvertes sans connexion (tout le reste exige une session). */
const PAGES_PUBLIQUES = ["/login", "/mot-de-passe-oublie", "/auth/confirm"];

/**
 * API appelées par une machine, sans session : elles se protègent elles-mêmes
 * avec un secret (voir /api/flux/refresh).
 */
const API_AVEC_SECRET = ["/api/flux/refresh"];

// Important : Next.js n'intègre les variables NEXT_PUBLIC_* au site que si elles sont écrites
// en toutes lettres (process.env.NEXT_PUBLIC_X). Un accès par nom dynamique donnerait « undefined ».
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Réponse claire (et fermée) quand le site est mal configuré, au lieu d'un plantage opaque. */
function configurationIncomplete(manquantes: string[]) {
  return new NextResponse(
    `Site mal configuré : variable(s) manquante(s) sur l'hébergeur : ${manquantes.join(", ")}.\n` +
      "Ajoute-les (Vercel > Settings > Environment Variables) puis redéploie.",
    { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
  );
}

function adresseValide(valeur: string | undefined): boolean {
  try {
    const u = new URL(valeur ?? "");
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export async function updateSession(request: NextRequest) {
  const manquantes = [
    ...(SUPABASE_URL ? [] : ["NEXT_PUBLIC_SUPABASE_URL"]),
    ...(SUPABASE_ANON_KEY ? [] : ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]),
  ];
  if (manquantes.length > 0) return configurationIncomplete(manquantes);

  if (!adresseValide(SUPABASE_URL)) {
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
  // Si Supabase ne répond pas, on considère la personne comme non connectée (accès fermé).
  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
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
