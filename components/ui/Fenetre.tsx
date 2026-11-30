"use client";

import { createContext, useContext, useRef, type ReactNode } from "react";

const Ctx = createContext<() => void>(() => {});
/** Pour fermer la fenêtre depuis un formulaire qu'elle contient. */
export const useFermerFenetre = () => useContext(Ctx);

/** Fenêtre modale (rayon 20 px) ouverte par un bouton. */
export function Fenetre({
  bouton, titre, children, variante = "primaire", large = false,
}: {
  bouton: ReactNode; titre: string; children: ReactNode;
  variante?: "primaire" | "secondaire"; large?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fermer = () => ref.current?.close();
  return (
    <>
      <button type="button" className={variante === "primaire" ? "btn-primaire" : "btn-secondaire"} onClick={() => ref.current?.showModal()}>
        {bouton}
      </button>
      <dialog
        ref={ref}
        onClick={(e) => { if (e.target === ref.current) fermer(); }}
        className={`bg-papier text-encre rounded-carte border-trait-papier m-auto max-h-[90dvh] w-[min(${large ? "760px" : "560px"},calc(100vw-24px))] overflow-y-auto border-2 p-6 backdrop:bg-encre/60`}
        style={{ width: `min(${large ? 760 : 560}px, calc(100vw - 24px))` }}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="titre-section">{titre}</h2>
          <button type="button" onClick={fermer} className="btn-secondaire !min-h-11 lg:!min-h-9 !px-3" aria-label="Fermer">Fermer</button>
        </div>
        <Ctx.Provider value={fermer}>{children}</Ctx.Provider>
      </dialog>
    </>
  );
}
