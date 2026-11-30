import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitre } from "@/components/PageTitre";
import { exigerProfil } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { EditeurScript } from "./EditeurScript";

export const metadata: Metadata = { title: "Script" };

export default async function PageScript({ params }: { params: Promise<{ id: string }> }) {
  await exigerProfil();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: s } = await supabase.from("sujets").select("id, titre").eq("id", id).maybeSingle();
  if (!s) notFound();
  const { data: sc } = await supabase.from("scripts").select("*").eq("sujet_id", id).maybeSingle();

  return (
    <>
      <p className="mb-3"><Link href="/scripts" className="corps-fort text-bleu-direct underline underline-offset-4">← Scripts</Link>
        {" · "}<Link href={`/sujets/${s.id}`} className="corps-fort text-bleu-direct underline underline-offset-4">Fiche du sujet</Link></p>
      <PageTitre bandeau="Compte rendu (pas très) intégral" titre={s.titre}>
        Trois temps, toujours dans cet ordre.
      </PageTitre>
      <EditeurScript
        sujetId={s.id}
        modifieLe={sc?.modifie_le ?? ""}
        valeurs={{ ils_lont_dit: sc?.ils_lont_dit ?? "", on_texplique: sc?.on_texplique ?? "", cest_dit: sc?.cest_dit ?? "" }}
      />
    </>
  );
}
