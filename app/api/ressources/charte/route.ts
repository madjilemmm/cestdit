import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

/** Charte graphique en téléchargement (protégée par le middleware : session obligatoire). */
export async function GET() {
  try {
    const contenu = await readFile(path.join(process.cwd(), "CHARTE-GRAPHIQUE.md"));
    return new NextResponse(contenu, {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": 'attachment; filename="CHARTE-GRAPHIQUE-cest-dit.md"',
        "cache-control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ erreur: "Charte introuvable." }, { status: 404 });
  }
}
