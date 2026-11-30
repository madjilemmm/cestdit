import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Pages ouvertes sans connexion (tout le reste exige une session). */
const PAGES_PUBLIQUES = ["/login", "/mot-de-passe-oublie", "/auth/confirm"];

/**
 * API appelées par une machine, sans session : elles se protègent elles-mêmes
 * avec un secret (voir /api/flux/refresh).
 */
const API_AVEC_SECRET = ["/api/flux/refresh"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
