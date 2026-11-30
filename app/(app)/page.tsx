import type { Metadata } from "next";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { exigerProfil } from "@/lib/profil";

export const metadata: Metadata = { title: "Tableau de bord" };

const BLOCS = [
  { titre: "Dépêches les plus chaudes", note: "Le flux arrive à l'étape suivante.", vide: DIDASCALIES.aucuneDepeche },
  { titre: "Publications de la semaine", note: "Elles apparaîtront ici quand le calendrier sera là.", vide: DIDASCALIES.vide },
  { titre: "Contenus bloqués", note: "Ceux qui coincent dans le pipeline.", vide: DIDASCALIES.vide },
  { titre: "Prochaines dates politiques", note: "Votes, débats, élections.", vide: DIDASCALIES.vide },
];

export default async function TableauDeBord() {
  const profil = await exigerProfil();
  const prenom = profil.nom?.trim().split(/\s+/)[0] || null;
  return (
    <>
      <PageTitre bandeau="Compte rendu (pas très) intégral" titre={prenom ? `Salut ${prenom}.` : "Salut."}>
        Voilà où en est le média aujourd&apos;hui.
      </PageTitre>
      <div className="grid gap-5 md:grid-cols-2">
        {BLOCS.map((b) => (
          <section key={b.titre} className="carte carte-blanche">
            <h2 className="titre-carte mb-1">{b.titre}</h2>
            <p className="secondaire discret mb-5">{b.note}</p>
            <Didascalie>{b.vide}</Didascalie>
          </section>
        ))}
      </div>
    </>
  );
}
