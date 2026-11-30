/** « Le Point » : le chiffre clé dans un grand point jaune-signal, avec sa phrase dessous. */
export function Point({ valeur, libelle, taille = 96 }: { valeur: number | string; libelle: string; taille?: number }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div
        className="bg-jaune-signal text-encre font-display flex items-center justify-center rounded-pastille"
        style={{ width: taille, height: taille, fontSize: Math.round(taille * 0.46), lineHeight: 1 }}
      >
        {valeur}
      </div>
      {libelle ? <p className="texte-fort max-w-[11rem]">{libelle}</p> : null}
    </div>
  );
}
