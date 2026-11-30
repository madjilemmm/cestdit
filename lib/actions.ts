import "server-only";
import { exigerProfil } from "@/lib/profil";
import type { Etat } from "@/lib/types-actions";


export const texte = (f: FormData, cle: string): string => String(f.get(cle) ?? "").trim();
export const texteOuNull = (f: FormData, cle: string): string | null => texte(f, cle) || null;
export const nombreOuNull = (f: FormData, cle: string): number | null => {
  const v = texte(f, cle);
  if (v === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
export const coche = (f: FormData, cle: string): boolean => f.get(cle) === "on" || f.get(cle) === "true";

/** Message lisible à partir d'une erreur de la base (les règles de la charte sont écrites en français dans le SQL). */
export function messageErreur(e: { message: string; code?: string } | null | undefined): string {
  if (!e) return "Ça n'a pas marché.";
  if (/^Impossible|^Seul un admin/.test(e.message)) return e.message;
  if (e.code === "23505") return "Ça existe déjà.";
  if (e.code === "23514") return "Une règle n'est pas respectée : relis les champs obligatoires.";
  if (e.code === "42501") return "Tu n'as pas le droit de faire ça.";
  console.error("erreur base:", e.code, e.message);
  return "Ça n'a pas marché. Réessaie dans un instant.";
}

export { exigerProfil };
export type { Etat };
