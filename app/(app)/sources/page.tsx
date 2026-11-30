import type { Metadata } from "next";
import Link from "next/link";
import { Didascalie, DIDASCALIES } from "@/components/Didascalie";
import { PageTitre } from "@/components/PageTitre";
import { PastilleStatut } from "@/components/PastilleStatut";
import { StickerFormat } from "@/components/StickerFormat";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sources & fact-checking" };

type Ligne = { id: string; titre: string; format: string | null; statut: string; bloque: boolean; verifie_par: string | null; sources_contenu: { count: number }[] };

export default async function PageSources({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  await exigerProfil();
  const { filtre } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("sujets")
    .select("id, titre, format, statut, bloque, verifie_par, sources_contenu(count)")
    .order("created_at", { ascending: false })
    .limit(300);
  const tous = (data ?? []) as unknown as Ligne[];
  const nb = (l: Ligne) => l.sources_contenu?.[0]?.count ?? 0;
  const liste = filtre === "tous" ? tous : tous.filter((l) => nb(l) === 0 || !l.verifie_par);

  return (
    <>
      <PageTitre bandeau="Compte rendu (pas très) intégral" titre="Sources & fact-checking">
        Un contenu ne passe en « Validé » qu&apos;avec au moins une source et la case « Vérifié par ». Une citation entre
        guillemets, c&apos;est mot pour mot, avec le nom, la fonction, la date et la source.
      </PageTitre>
      <div className="mb-5 flex gap-2">
        <Link href="/sources" className={`pastille !min-h-9 !px-4 !text-[14px] ${filtre !== "tous" ? "pastille-encre" : ""}`}>À traiter</Link>
        <Link href="/sources?filtre=tous" className={`pastille !min-h-9 !px-4 !text-[14px] ${filtre === "tous" ? "pastille-encre" : ""}`}>Tous les contenus</Link>
      </div>
      {liste.length === 0 ? (
        <div className="carte carte-blanche"><Didascalie>{DIDASCALIES.vide}</Didascalie><p className="secondaire discret mt-2">Tout est sourcé et vérifié.</p></div>
      ) : (
        <ul className="flex flex-col gap-3">
          {liste.map((l, i) => (
            <li key={l.id}>
              <Link href={`/sources/${l.id}`} className="carte carte-blanche flex flex-wrap items-center gap-4 no-underline !p-5">
                <StickerFormat format={l.format} hauteur={28} rang={i} />
                <span className="titre-carte min-w-48 flex-1">{l.titre}</span>
                <PastilleStatut statut={l.statut} bloque={l.bloque} />
                <span className={`pastille ${nb(l) === 0 ? "pastille-rose" : ""}`}>{nb(l)} source{nb(l) > 1 ? "s" : ""}</span>
                <span className={`pastille ${l.verifie_par ? "pastille-menthe" : "pastille-jaune"}`}>{l.verifie_par ? "Vérifié" : "À vérifier"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
