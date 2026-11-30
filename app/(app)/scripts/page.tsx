import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { StickerFormat } from "@/components/StickerFormat";
import { formaterDate } from "@/lib/constantes";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Scripts" };

type Ligne = { id: string; titre: string; format: string | null; statut: string; bloque: boolean; scripts: Script | Script[] | null };
type Script = { ils_lont_dit: string; on_texplique: string; cest_dit: string; modifie_le: string };

export default async function PageScripts() {
  await exigerProfil();
  const supabase = await createClient();
  const { data } = await supabase
    .from("sujets")
    .select("id, titre, format, statut, bloque, scripts(ils_lont_dit, on_texplique, cest_dit, modifie_le)")
    .neq("statut", "publie")
    .order("created_at", { ascending: false })
    .limit(200);
  const sujets = (data ?? []) as unknown as Ligne[];
  return (
    <>
      <PageTitre bandeau="On t'explique" titre="Scripts">
        Un script, trois temps fixes : Ils l&apos;ont dit, On t&apos;explique, C&apos;est dit. Choisis un sujet pour l&apos;écrire.
      </PageTitre>
      {sujets.length === 0 ? <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie></div> : (
        <ul className="flex flex-col gap-3">
          {sujets.map((s, i) => {
            // Relation un-à-un : selon la version, l'API renvoie un objet ou une liste.
            const sc = Array.isArray(s.scripts) ? s.scripts[0] : s.scripts;
            const mots = sc ? `${sc.ils_lont_dit} ${sc.on_texplique} ${sc.cest_dit}`.trim().split(/\s+/).filter(Boolean).length : 0;
            return (
              <li key={s.id}>
                <Link href={`/scripts/${s.id}`} className="carte carte-blanche flex flex-wrap items-center gap-4 no-underline !p-5">
                  <StickerFormat format={s.format} hauteur={28} rang={i} />
                  <span className="titre-carte min-w-48 flex-1">{s.titre}</span>
                  <PastilleStatut statut={s.statut} bloque={s.bloque} />
                  <span className="secondaire discret">{mots > 0 ? `${mots} mots · modifié le ${formaterDate(sc!.modifie_le)}` : "Pas encore écrit"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
