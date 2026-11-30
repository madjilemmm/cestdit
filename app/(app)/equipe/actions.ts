"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { exigerAdmin, type Role } from "@/lib/profil";

export type EtatEquipe = { ok?: string; erreur?: string; lien?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Adresse publique du site, d'après la requête de l'admin (toujours la bonne : celle qu'il utilise en ce moment).
 * La variable NEXT_PUBLIC_SITE_URL ne sert que de secours, et jamais si elle vaut « localhost » alors qu'on est en ligne.
 */
async function adresseDuSite(): Promise<string> {
  const h = await headers();
  const hote = h.get("x-forwarded-host") ?? h.get("host");
  if (hote) return `${h.get("x-forwarded-proto") ?? (hote.startsWith("localhost") ? "http" : "https")}://${hote}`;
  const fixe = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  return fixe && /^https?:\/\//.test(fixe) ? fixe : "https://localhost";
}

/**
 * Crée un lien à usage unique, SANS envoyer d'email : la personne clique, choisit son mot de passe et entre.
 * `invite` crée le compte ; `recovery` sert pour un compte qui existe déjà (nouveau lien, mot de passe oublié).
 */
async function creerLien(email: string, type: "invite" | "recovery", nom?: string): Promise<{ lien?: string; erreur?: string; dejaLa?: boolean }> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink(
    type === "invite" ? { type, email, options: nom ? { data: { nom } } : undefined } : { type, email },
  );
  if (error || !data?.properties?.hashed_token) {
    if (error && /already|registered|exists/i.test(error.message)) return { dejaLa: true, erreur: "Cette personne fait déjà partie de l'équipe." };
    console.error("generateLink", error?.message);
    return { erreur: "Impossible de créer le lien. Réessaie dans un instant." };
  }
  const base = await adresseDuSite();
  return { lien: `${base}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=${type}` };
}

/**
 * Invite quelqu'un. Par défaut : un LIEN à envoyer toi-même (message, WhatsApp, Signal…), qui marche toujours.
 * Option « par email » : n'arrive que si un envoi d'emails est branché sur Supabase (voir le README) ; sinon on donne le lien.
 */
export async function inviter(_prev: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  await exigerAdmin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  const parEmail = formData.get("mode") === "email";
  if (!EMAIL.test(email)) return { erreur: "Cette adresse email n'a pas l'air valide." };

  if (parEmail) {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.inviteUserByEmail(email, { data: nom ? { nom } : undefined });
    if (!error) {
      revalidatePath("/equipe");
      return { ok: `Email envoyé à ${email}. S'il n'arrive pas, crée plutôt un lien.` };
    }
    if (/already|registered|exists/i.test(error.message)) return { erreur: "Cette personne fait déjà partie de l'équipe." };
    // L'email n'est pas parti (envoi gratuit de Supabase limité) : on bascule sur le lien.
    const r = await creerLien(email, "invite", nom);
    revalidatePath("/equipe");
    if (r.lien) return { ok: "L'email n'est pas parti (l'envoi gratuit de Supabase est très limité). Voici le lien à envoyer toi-même :", lien: r.lien };
    return { erreur: r.erreur };
  }

  const r = await creerLien(email, "invite", nom);
  revalidatePath("/equipe");
  if (r.lien) return { ok: "C'est prêt. Envoie ce lien à la personne (message, WhatsApp, Signal…) :", lien: r.lien };
  return { erreur: r.erreur };
}

/** Nouveau lien pour un compte existant : invitation expirée, mot de passe oublié, email jamais reçu. */
export async function lienPourMembre(_prev: EtatEquipe, formData: FormData): Promise<EtatEquipe> {
  const moi = await exigerAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id || id === moi.id) return { erreur: "Utilise « Mot de passe oublié » pour ton propre compte." };
  const supabase = await createClient();
  const { data: profil } = await supabase.from("profiles").select("email").eq("id", id).maybeSingle();
  if (!profil) return { erreur: "Membre introuvable." };
  const r = await creerLien(profil.email, "recovery");
  if (r.lien) return { ok: "Voici un nouveau lien, valable une seule fois :", lien: r.lien };
  return { erreur: r.erreur };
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
