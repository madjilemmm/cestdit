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

/** Profil de la personne connectée, ou redirection vers /login. */
export async function exigerProfil(): Promise<Profil> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profil } = await supabase
    .from("profiles")
    .select("id, email, nom, role, created_at")
    .eq("id", user.id)
    .single();

  // Compte retiré de l'équipe (profil supprimé) : on referme la session.
  if (!profil) {
    await supabase.auth.signOut();
    redirect("/login");
  }
  return profil as Profil;
}

/** Réservé aux admins : sinon retour au tableau de bord. */
export async function exigerAdmin(): Promise<Profil> {
  const profil = await exigerProfil();
  if (profil.role !== "admin") redirect("/");
  return profil;
}
