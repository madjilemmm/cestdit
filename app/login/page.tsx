import type { Metadata } from "next";
import { EcranBleu } from "@/components/EcranBleu";
import { FormulaireConnexion } from "./FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

export default async function PageLogin({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { erreur } = await searchParams;
  return (
    <EcranBleu>
      <FormulaireConnexion lienInvalide={erreur === "lien"} />
    </EcranBleu>
  );
}
