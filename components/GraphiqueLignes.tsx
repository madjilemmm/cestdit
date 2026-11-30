import { couleurGraphique } from "@/lib/constantes";

export type Serie = { nom: string; points: { x: string; y: number }[] };

/**
 * Courbes d'évolution en SVG, sur fond encre (« Le Point » : chaque valeur est un point).
 * Les couleurs tournent (jamais une couleur par camp ou par parti) ; la légende porte les noms.
 */
export function GraphiqueLignes({ series, libelles, titre, unite = "" }: { series: Serie[]; libelles: string[]; titre: string; unite?: string }) {
  const L = 720, H = 280, MG = { g: 56, d: 16, h: 16, b: 44 };
  const max = Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.y)));
  const pas = Math.pow(10, Math.floor(Math.log10(max)));
  const maxArrondi = Math.ceil(max / pas) * pas;
  const x = (i: number) => MG.g + (libelles.length <= 1 ? (L - MG.g - MG.d) / 2 : (i * (L - MG.g - MG.d)) / (libelles.length - 1));
  const y = (v: number) => MG.h + (1 - v / maxArrondi) * (H - MG.h - MG.b);
  const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

  return (
    <figure className="bg-encre text-papier rounded-carte p-5">
      <figcaption className="titre-carte mb-3">{titre}</figcaption>
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={titre} className="h-auto w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={MG.g} x2={L - MG.d} y1={y(maxArrondi * t)} y2={y(maxArrondi * t)} stroke="var(--encre-douce)" strokeWidth="1.5" />
            <text x={MG.g - 8} y={y(maxArrondi * t) + 4} textAnchor="end" fontSize="11" fill="var(--gris-note)" fontWeight="600">{fmt(Math.round(maxArrondi * t))}{unite}</text>
          </g>
        ))}
        {libelles.map((l, i) => (i % Math.ceil(libelles.length / 8) === 0 ? (
          <text key={l} x={x(i)} y={H - 18} textAnchor="middle" fontSize="11" fill="var(--gris-note)" fontWeight="600">{l}</text>
        ) : null))}
        {series.map((s, rang) => {
          const couleur = couleurGraphique(rang);
          const pts = s.points.map((p) => ({ cx: x(libelles.indexOf(p.x)), cy: y(p.y) })).filter((p) => p.cx >= 0);
          return (
            <g key={s.nom}>
              {pts.length > 1 ? <polyline points={pts.map((p) => `${p.cx},${p.cy}`).join(" ")} fill="none" stroke={couleur} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /> : null}
              {pts.map((p, i) => <circle key={i} cx={p.cx} cy={p.cy} r="5" fill={couleur} />)}
            </g>
          );
        })}
      </svg>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {series.map((s, rang) => (
          <li key={s.nom} className="corps-fort flex items-center gap-2">
            <span className="inline-block size-3 rounded-pastille" style={{ background: couleurGraphique(rang) }} aria-hidden />{s.nom}
          </li>
        ))}
      </ul>
    </figure>
  );
}
