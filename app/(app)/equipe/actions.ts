"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { exigerAdmin, type Role } from "@/lib/profil";

export type EtatEquipe = { ok?: string; erreur?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Invite quelqu'un par email : Supabase envoie le lien pour choisir son mot de passe. */
export async function inviter(_prev: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  await exigerAdmin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  if (!EMAIL.test(email)) return { erreur: "Cette adresse email n'a pas l'air valide." };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: nom ? { nom } : undefined,
  });
  if (error) {
    const dejaLa = /already|registered|exists/i.test(error.message);
    return { erreur: dejaLa ? "Cette personne fait déjà partie de l'équipe." : "L'invitation n'est pas partie. Réessaie dans un instant." };
  }

  revalidatePath("/equipe");
  return { ok: `Invitation envoyée à ${email}.` };
}

/** Change le rôle d'un·e autre membre. On ne change jamais son propre rôle. */
export async function changerRole(formData: FormData) {
  const moi = await exigerAdmin();
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  if (!id || id === moi.id || (role !== "admin" && role !== "membre")) return;

  // Via le client de la personne connectée : la règle RLS « admin seulement » s'applique aussi.
  const supabase = await createClient();
  await supabase.from("profiles").update({ role }).eq("id", id);
  revalidatePath("/equipe");
}

/** Retire un·e membre : son compte est supprimé, il ou elle ne peut plus se connecter. */
export async function retirer(formData: FormData) {
  const moi = await exigerAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id || id === moi.id) return;

  const admin = createAdminClient();
  await admin.auth.admin.deleteUser(id);
  revalidatePath("/equipe");
}
