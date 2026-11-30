import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";

export default function Introuvable() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-4 px-8">
      <h1 className="titre-page">Page introuvable.</h1>
      <Didascalie>{DIDASCALIES.erreur}</Didascalie>
      <Link href="/" className="btn-primaire">Retour au tableau de bord</Link>
    </main>
  );
}
