/** Calcul de dates « YYYY-MM-DD » (sans fuseau : on travaille sur des jours entiers). */
const parse = (s: string) => new Date(`${s}T12:00:00Z`);
export const ymd = (d: Date) => d.toISOString().slice(0, 10);
export const ajouterJours = (s: string, n: number) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
export const lundiDe = (s: string) => ajouterJours(s, -((parse(s).getUTCDay() + 6) % 7));
export const aujourdhuiParis = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const dateValide = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s).getTime());
export const premierDuMois = (s: string) => `${s.slice(0, 7)}-01`;
export const dernierDuMois = (s: string) => { const d = parse(premierDuMois(s)); d.setUTCMonth(d.getUTCMonth() + 1, 0); return ymd(d); };
export const moisSuivant = (s: string, n: number) => { const d = parse(premierDuMois(s)); d.setUTCMonth(d.getUTCMonth() + n, 1); return ymd(d); };
export const libelle = (s: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...opts }).format(parse(s));
