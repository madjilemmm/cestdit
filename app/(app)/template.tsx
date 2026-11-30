/** Rejoué à chaque navigation : la page apparaît en douceur au lieu de « sauter ». */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-entree">{children}</div>;
}
