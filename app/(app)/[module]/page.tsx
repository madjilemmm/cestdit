import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { MODULES } from "@/lib/nav";

type Params = { module: string };

const trouver = (slug: string) => MODULES.find((m) => m.slug === slug && m.slug !== "");

export function generateStaticParams() {
  return MODULES.filter((m) => m.slug !== "").map((m) => ({ module: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const m = trouver((await params).module);
  return { title: m?.nom ?? "Introuvable" };
}

/**
 * Page d'attente des modules pas encore construits.
 * Chaque module aura plus tard son propre dossier, qui prend la priorité sur celle-ci.
 */
export default async function ModuleAVenir({ params }: { params: Promise<Params> }) {
  const m = trouver((await params).module);
  if (!m) notFound();
  return (
    <>
      <PageTitre bandeau="À venir" titre={m.nom}>
        {m.aQuoiCaSert}
      </PageTitre>
      <div className="carte carte-blanche">
        <p className="corps mb-3">Ce module arrive dans une prochaine étape.</p>
        <Didascalie>{DIDASCALIES.vide}</Didascalie>
      </div>
    </>
  );
}
