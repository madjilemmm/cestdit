import type { Metadata } from "next";
import { EcranBleu } from "@/components/EcranBleu";
import { FormulaireNouveau } from "./FormulaireNouveau";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

// Page protégée par le middleware : il faut avoir cliqué sur le lien reçu par email.
export default function PageNouveauMotDePasse() {
  return (
    <EcranBleu>
      <FormulaireNouveau />
    </EcranBleu>
  );
}
