import type { Metadata } from "next";
import Image from "next/image";
import { Download, FileText } from "lucide-react";
import { PageTitre } from "@/components/PageTitre";
import { FORMATS } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";

export const metadata: Metadata = { title: "Ressources de marque" };

type Fichier = { fichier: string; nom: string; usage: string; fond: "papier" | "encre" | "bleu" | "blanc"; ratio: number };
const FOND = { papier: "bg-papier", encre: "bg-encre", bleu: "bg-bleu-direct", blanc: "bg-blanc" } as const;

const GROUPES: { titre: string; aide: string; fichiers: Fichier[] }[] = [
  { titre: "Logo principal : la Tribune", aide: "Encre sur fond clair, papier sur encre ou bleu. La version couleur : seulement en grand, sur encre, bleu ou rose.", fichiers: [
    { fichier: "cestdit-logo-encre.svg", nom: "Encre", usage: "Fonds clairs", fond: "papier", ratio: 1 },
    { fichier: "cestdit-logo-papier.svg", nom: "Papier", usage: "Sur encre ou bleu", fond: "bleu", ratio: 1 },
    { fichier: "cestdit-logo-couleur.svg", nom: "Couleur", usage: "Encre, bleu ou rose ; en grand", fond: "encre", ratio: 1 },
  ] },
  { titre: "Logo horizontal", aide: "Pour les en-têtes et tout espace en longueur. 24 px de haut minimum.", fichiers: [
    { fichier: "cestdit-horizontal-encre.svg", nom: "Encre", usage: "Fonds clairs", fond: "papier", ratio: 596.3 / 122.9 },
    { fichier: "cestdit-horizontal-papier.svg", nom: "Papier", usage: "Sur encre ou bleu", fond: "encre", ratio: 596.3 / 122.9 },
  ] },
  { titre: "Nom seul", aide: "Quand l'icône est déjà visible sur le même écran.", fichiers: [
    { fichier: "cestdit-nom-encre.svg", nom: "Encre", usage: "Fonds clairs", fond: "papier", ratio: 3.5 },
    { fichier: "cestdit-nom-papier.svg", nom: "Papier", usage: "Sur encre ou bleu", fond: "encre", ratio: 3.5 },
  ] },
  { titre: "Icône", aide: "Sous 48 px : favicon, onglet, filigrane, petits boutons. 16 px minimum.", fichiers: [
    { fichier: "cestdit-icone-encre.svg", nom: "Encre", usage: "Fonds clairs", fond: "papier", ratio: 220 / 254 },
    { fichier: "cestdit-icone-papier.svg", nom: "Papier", usage: "Sur encre ou bleu", fond: "encre", ratio: 220 / 254 },
    { fichier: "cestdit-icone-couleur.svg", nom: "Couleur", usage: "Favicon", fond: "blanc", ratio: 220 / 254 },
  ] },
  { titre: "Avatars", aide: "L'avatar jaune est l'officiel. Les autres : ponctuellement, jamais par défaut.", fichiers: [
    { fichier: "cestdit-avatar-jaune.svg", nom: "Jaune (officiel)", usage: "Photo de profil du média", fond: "blanc", ratio: 1 },
    { fichier: "cestdit-avatar-bleu.svg", nom: "Bleu", usage: "Opération spéciale", fond: "blanc", ratio: 1 },
    { fichier: "cestdit-avatar-rose.svg", nom: "Rose", usage: "Opération spéciale", fond: "blanc", ratio: 1 },
    { fichier: "cestdit-avatar-menthe.svg", nom: "Menthe", usage: "Opération spéciale", fond: "blanc", ratio: 1 },
  ] },
  { titre: "Stickers des formats « -dit »", aide: "Un seul par élément, légèrement inclinés, jamais sur un fond de leur propre couleur.", fichiers:
    FORMATS.map((f) => ({ fichier: f.fichier, nom: f.nom, usage: f.sens, fond: "blanc" as const, ratio: f.ratio })) },
];

export default async function PageRessources() {
  await exigerProfil();
  return (
    <>
      <PageTitre bandeau="La marque en bref" titre="Ressources de marque">
        La charte et les fichiers officiels. On ne les redessine jamais : on les télécharge, on les pose, c&apos;est tout.
      </PageTitre>

      <section className="carte carte-blanche mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="titre-carte mb-1">Charte graphique</h2>
          <p className="corps discret">Couleurs, typographies, logo, formats, ton. Le document de référence.</p>
        </div>
        <a href="/api/ressources/charte" className="btn-primaire"><FileText size={18} strokeWidth={2.4} aria-hidden />Télécharger la charte</a>
      </section>

      <div className="flex flex-col gap-10">
        {GROUPES.map((g) => (
          <section key={g.titre} aria-label={g.titre}>
            <h2 className="titre-section mb-1">{g.titre}</h2>
            <p className="secondaire discret mb-4">{g.aide}</p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.fichiers.map((f) => {
                const h = Math.min(120, Math.round(240 / f.ratio));
                return (
                  <li key={f.fichier} className="carte carte-blanche flex flex-col gap-3 !p-4">
                    <div className={`${FOND[f.fond]} rounded-champ flex min-h-36 items-center justify-center p-5`}>
                      <Image src={`/brand/${f.fichier}`} alt={`${g.titre} — ${f.nom}`} width={Math.round(h * f.ratio)} height={h} unoptimized style={{ maxWidth: "100%", height: "auto" }} />
                    </div>
                    <div>
                      <p className="corps-fort">{f.nom}</p>
                      <p className="secondaire discret">{f.usage}</p>
                    </div>
                    <a href={`/brand/${f.fichier}`} download className="btn-secondaire !min-h-10 self-start !px-4 !text-[14px]"><Download size={16} strokeWidth={2.4} aria-hidden />Télécharger le SVG</a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
