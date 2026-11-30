"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { GROUPES, MODULES } from "@/lib/nav";
import { Marque } from "@/components/Marque";
import { deconnexion } from "@/app/(app)/actions";

type Props = { nom: string; email: string; estAdmin: boolean };

function actif(pathname: string, href: string, aussi: string[] = []) {
  return [href, ...aussi].some((h) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(h + "/")));
}

function Liste({ estAdmin, onNavigate }: { estAdmin: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const visibles = MODULES.filter((m) => !m.masque && (!m.adminSeulement || estAdmin));
  return (
    <div className="flex flex-col gap-4">
      {GROUPES.map((g) => {
        const items = visibles.filter((m) => m.groupe === g);
        if (items.length === 0) return null;
        return (
          <div key={g || "haut"}>
            {g ? <p className="bandeau text-gris-note mb-2 px-6">{g}</p> : null}
            <ul className="flex flex-col gap-0.5">
              {items.map((m) => {
                const Icone = m.icone;
                const estActif = actif(pathname, m.href, m.aussi);
                return (
                  <li key={m.slug} className="relative">
                    {/* Le point final marque l'élément actif. */}
                    {estActif ? <span className="bg-jaune-signal absolute left-2 top-1/2 size-2.5 -translate-y-1/2 rounded-pastille" aria-hidden /> : null}
                    <Link
                      href={m.href}
                      onClick={onNavigate}
                      aria-current={estActif ? "page" : undefined}
                      className={`text-papier flex items-center gap-3 rounded-pastille py-2.5 pl-7 pr-4 lg:py-1.5 text-[15px] leading-normal hover:underline hover:underline-offset-4 ${estActif ? "font-extrabold" : "font-semibold"}`}
                    >
                      <Icone size={19} strokeWidth={2.4} aria-hidden />
                      <span>{m.nom}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function Pied({ nom, email, estAdmin }: Props) {
  return (
    <div className="border-encre-douce border-t-2 px-4 pb-5 pt-4">
      <p className="corps-fort truncate">{nom}</p>
      <p className="secondaire text-gris-note truncate">{email}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className={`pastille ${estAdmin ? "pastille-jaune" : ""}`}>
          {estAdmin ? "Admin" : "Membre"}
        </span>
        <form action={deconnexion}>
          <button type="submit" className="corps-fort text-papier border-papier inline-flex min-h-11 items-center gap-2 rounded-pastille border-2 px-3.5">
            <LogOut size={16} strokeWidth={2.4} aria-hidden />
            Sortir
          </button>
        </form>
      </div>
    </div>
  );
}

export function Navigation(props: Props) {
  const [ouvert, setOuvert] = useState(false);
  const pathname = usePathname();

  // Referme le tiroir quand on change de page.
  useEffect(() => setOuvert(false), [pathname]);

  return (
    <>
      {/* Ordinateur : barre latérale fixe */}
      <aside className="bg-encre text-papier fixed inset-y-0 left-0 z-30 hidden w-[288px] flex-col lg:flex">
        <div className="px-6 pb-4 pt-7">
          <Link href="/" aria-label="C'est dit. — tableau de bord">
            <Marque logo="horizontal-papier" hauteur={30} />
          </Link>
        </div>
        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 py-2">
          <Liste estAdmin={props.estAdmin} />
        </nav>
        <Pied {...props} />
      </aside>

      {/* Mobile : barre du haut (icône seule) + tiroir */}
      <header className="bg-encre text-papier zone-sure-haut sticky top-0 z-30 flex min-h-16 items-center justify-between px-4 lg:hidden">
        <Link href="/" aria-label="C'est dit. — tableau de bord" className="inline-flex min-h-11 items-center pr-4">
          <Marque logo="icone-papier" hauteur={32} />
        </Link>
        <button
          type="button"
          onClick={() => setOuvert(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={ouvert}
          className="text-papier inline-flex size-11 items-center justify-center"
        >
          <Menu size={26} strokeWidth={2.4} />
        </button>
      </header>

      {ouvert ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="bg-encre/60 absolute inset-0" aria-label="Fermer le menu" onClick={() => setOuvert(false)} />
          <div className="bg-encre text-papier zone-sure-haut zone-sure-bas absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col">
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <Marque logo="horizontal-papier" hauteur={28} />
              <button type="button" onClick={() => setOuvert(false)} aria-label="Fermer le menu" className="text-papier inline-flex size-11 items-center justify-center">
                <X size={24} strokeWidth={2.4} />
              </button>
            </div>
            <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 py-2">
              <Liste estAdmin={props.estAdmin} onNavigate={() => setOuvert(false)} />
            </nav>
            <Pied {...props} />
          </div>
        </div>
      ) : null}
    </>
  );
}
