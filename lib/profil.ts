import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "membre";

export type Profil = {
  id: string;
  email: string;
  nom: string | null;
  role: Role;
  created_at: string;
};

/**
 * Lit le profil de la personne connectée, une seule fois par requête (React `cache`) :
 * le layout et la page partagent le même résultat au lieu de le redemander.
 * Le jeton est vérifié localement quand c'est possible (getClaims) : pas d'aller-retour réseau en plus.
 */
const lireProfil = cache(async (): Promise<Profil | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: profil } = await supabase
    .from("profiles")
    .select("id, email, nom, role, created_at")
    .eq("id", id)
    .single();
  return (profil as Profil | null) ?? null;
});

/** Profil de la personne connectée, ou redirection vers /login. */
export async function exigerProfil(): Promise<Profil> {
  const profil = await lireProfil();
  if (!profil) {
    // Compte retiré de l'équipe (profil supprimé) : on referme la session.
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }
  return profil;
}

/** Réservé aux admins : sinon retour au tableau de bord. */
export async function exigerAdmin(): Promise<Profil> {
  const profil = await exigerProfil();
  if (profil.role !== "admin") redirect("/");
  return profil;
}
