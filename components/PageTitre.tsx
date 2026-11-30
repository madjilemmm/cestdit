/** En-tête de page : le titre (Titan One), une phrase, et à droite l'action principale. */
export function PageTitre({
  titre,
  children,
  action,
}: {
  /** Ancien petit texte au-dessus du titre : plus affiché (on garde la prop pour ne rien casser). */
  bandeau?: string;
  titre: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="titre-page">{titre}</h1>
        {children ? <div className="corps discret mt-2 max-w-2xl">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
