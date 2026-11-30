import type { Metadata } from "next";
import { EcranBleu } from "@/components/EcranBleu";
import { FormulaireOubli } from "./FormulaireOubli";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function PageOubli() {
  return (
    <EcranBleu>
      <FormulaireOubli />
    </EcranBleu>
  );
}
