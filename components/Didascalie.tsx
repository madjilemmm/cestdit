/** Les didascalies du compte rendu : « (Silence dans l'hémicycle.) », etc. */
export const DIDASCALIES = {
  vide: "(Silence dans l'hémicycle.)",
  aucuneDepeche: "(L'hémicycle est désert.)",
  publie: "(Applaudissements sur tous les bancs.)",
  erreur: "(Brouhaha.)",
  chargement: "(Murmures.)",
  conflit: "(Exclamations sur de nombreux bancs.)",
} as const;

export function Didascalie({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`didascalie ${className}`}>{children}</p>;
}
