"use client";

import { useRef } from "react";
import { UserMinus } from "lucide-react";
import { retirer } from "./actions";

/** Bouton « danger » : la confirmation se fait par un tampon orange dans la modale. */
export function BoutonRetirer({ id, nom }: { id: string; nom: string }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn-danger" onClick={() => dialogue.current?.showModal()}>
        <UserMinus size={18} strokeWidth={2.4} aria-hidden />
        Retirer
      </button>
      <dialog
        ref={dialogue}
        className="bg-papier text-encre rounded-carte border-trait-papier m-auto w-[min(440px,calc(100vw-32px))] border-2 p-6 backdrop:bg-encre/60"
      >
        <h2 className="titre-section mb-3">Retirer {nom} ?</h2>
        <p className="corps mb-6">
          Son compte est supprimé : plus de connexion possible. Ses contenus restent là. Tu peux toujours
          l&apos;inviter de nouveau.
        </p>
        <form action={retirer} className="flex flex-wrap items-center justify-end gap-4">
          <input type="hidden" name="id" value={id} />
          <button type="button" className="btn-secondaire" onClick={() => dialogue.current?.close()}>
            Annuler
          </button>
          <button type="submit" className="btn-tampon px-5 py-3">Retirer</button>
        </form>
      </dialog>
    </>
  );
}
