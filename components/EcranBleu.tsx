import { Marque } from "@/components/Marque";

/**
 * Fond bleu-direct des écrans d'accès : logo papier en grand, carte papier dessous,
 * signature en dernier. Aucune couleur orange ici (trio interdit bleu + papier + orange).
 */
export function EcranBleu({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-bleu-direct flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      {/* Zone de protection : au moins la hauteur du micro autour du logo. */}
      <div className="anim-monte mb-8 mt-4">
        <Marque logo="principal-papier" hauteur={180} />
      </div>
      <div className="anim-monte w-full max-w-[420px]" style={{ animationDelay: "80ms" }}>
        {children}
      </div>
      <p className="texte-fort text-papier mt-8 text-center">Le dernier mot, c&apos;est toi.</p>
    </main>
  );
}

/** Message d'erreur doux : pastille rose-bulle + texte encre. */
export function MessageErreur({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="bg-rose-bulle text-encre corps-fort rounded-carte px-4 py-3">
      <span className="didascalie block">(Brouhaha.)</span>
      {children}
    </div>
  );
}
