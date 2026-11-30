/** En-tête de page : bandeau en capitales sur double règle, puis titre Titan One. */
export function PageTitre({
  bandeau,
  titre,
  children,
}: {
  bandeau: string;
  titre: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-8">
      <p className="bandeau mb-2">{bandeau}</p>
      <div className="double-regle mb-5" aria-hidden />
      <h1 className="titre-page">{titre}</h1>
      {children ? <div className="corps discret mt-3 max-w-2xl">{children}</div> : null}
    </header>
  );
}
