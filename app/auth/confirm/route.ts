import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Atterrissage des liens reçus par email (invitation, mot de passe oublié).
 * On vérifie le jeton, ce qui ouvre une session, puis on envoie la personne
 * choisir son mot de passe. La destination est fixe : pas de redirection libre.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const base = request.nextUrl.clone();
  base.search = "";

  if (tokenHash && (type === "invite" || type === "recovery")) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      base.pathname = "/nouveau-mot-de-passe";
      return NextResponse.redirect(base);
    }
  }

  base.pathname = "/login";
  base.searchParams.set("erreur", "lien");
  return NextResponse.redirect(base);
}
