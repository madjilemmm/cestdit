import type { Metadata } from "next";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { exigerAdmin, type Profil } from "@/lib/profil";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { changerRole } from "./actions";
import { BoutonLien } from "./BoutonLien";
import { BoutonRetirer } from "./BoutonRetirer";
import { FormulaireInvitation } from "./FormulaireInvitation";
import { Bouton } from "@/components/ui/Bouton";

export const metadata: Metadata = { title: "Équipe" };

export default async function PageEquipe() {
  const moi = await exigerAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, email, nom, role, created_at").order("created_at");
  const membres = (data ?? []) as Profil[];

  // Qui s'est déjà connecté·e au moins une fois ? (info réservée au serveur)
  const { data: liste } = await createAdminClient().auth.admin.listUsers({ perPage: 200 });
  const dejaConnecte = new Map((liste?.users ?? []).map((u) => [u.id, Boolean(u.last_sign_in_at)]));

  return (
    <>
      <PageTitre titre="Équipe">
        Invite, retire, donne les rôles.
      </PageTitre>

      <div className="flex flex-col gap-8">
        <FormulaireInvitation />

        <section aria-labelledby="titre-membres">
          <h2 id="titre-membres" className="titre-section mb-4">Les membres</h2>
          {membres.length === 0 ? (
            <Didascalie>{DIDASCALIES.vide}</Didascalie>
          ) : (
            <ul className="flex flex-col gap-3">
              {membres.map((m) => {
                const estMoi = m.id === moi.id;
                const nom = m.nom?.trim() || m.email.split("@")[0];
                return (
                  <li key={m.id} className="carte flex flex-wrap items-center justify-between gap-4 !p-5">
                    <div className="min-w-0">
                      <p className="corps-fort truncate">
                        {nom} {estMoi ? <span className="secondaire discret">(toi)</span> : null}
                      </p>
                      <p className="secondaire discret truncate">{m.email}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className={`pastille ${m.role === "admin" ? "pastille-jaune" : ""}`}>
                          {m.role === "admin" ? "Admin" : "Membre"}
                        </span>
                        {!dejaConnecte.get(m.id) ? <span className="pastille pastille-rose">Invitation en attente</span> : null}
                      </div>
                    </div>

                    {estMoi ? null : (
                      <div className="flex flex-wrap items-start gap-3">
                        <BoutonLien id={m.id} />
                        <form action={changerRole} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="role" value={m.role === "admin" ? "membre" : "admin"} />
                          <Bouton type="submit" className="btn-secondaire">
                            {m.role === "admin" ? "Passer membre" : "Passer admin"}
                          </Bouton>
                        </form>
                        <BoutonRetirer id={m.id} nom={nom} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
