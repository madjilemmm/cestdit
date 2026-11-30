"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { exigerProfil, messageErreur, texte, type Etat } from "@/lib/actions";
import { ETAPES } from "@/lib/constantes";
import { createClient } from "@/lib/supabase/server";

function rafraichir() {
  revalidatePath("/pipeline");
  revalidatePath("/sujets");
  revalidatePath("/");
}

/** Déplace une carte d'une colonne à l'autre. La base refuse « Validé » sans source ni vérification. */
export async function deplacer(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const vers = texte(f, "vers");
  if (!ETAPES.some((e) => e.id === vers)) return { erreur: "Étape inconnue." };
  const supabase = await createClient();
  const { error } = await supabase.from("sujets").update({ statut: vers }).eq("id", texte(f, "id"));
  if (error) return { erreur: messageErreur(error) };
  rafraichir();
  // Le contenu est prêt à être relu : on analyse son équilibre en arrière-plan, sans faire attendre.
  if (["relecture", "valide", "publie"].includes(vers)) {
    const id = texte(f, "id");
    after(async () => {
      try { const { analyserSujet } = await import("@/lib/ia/pluralisme"); await analyserSujet(id); } catch (e) { console.error("analyse auto", e); }
    });
  }
  return { ok: "Déplacé.", point: vers === "publie" || vers === "valide" };
}

export async function basculerBlocage(_p: Etat, f: FormData): Promise<Etat> {
  await exigerProfil();
  const bloque = texte(f, "bloque") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("sujets").update({ bloque, ...(bloque ? {} : { motif_blocage: null }) }).eq("id", texte(f, "id"));
  if (error) return { erreur: messageErreur(error) };
  rafraichir();
  return { ok: bloque ? "Bloqué." : "Débloqué." };
}
