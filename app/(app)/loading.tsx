/** Affiché instantanément pendant qu'une page charge : le site réagit tout de suite au clic. */
export default function Chargement() {
  return (
    <div aria-busy="true" aria-live="polite" className="page-entree">
      <p className="sr-only">(Murmures.)</p>
      <div className="squelette mb-3 h-10 w-64 max-w-full" />
      <div className="squelette mb-8 h-4 w-80 max-w-full" />
      <div className="mb-6 flex gap-2">
        <div className="squelette h-10 w-28 !rounded-pastille" />
        <div className="squelette h-10 w-28 !rounded-pastille" />
        <div className="squelette h-10 w-28 !rounded-pastille" />
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="carte flex items-start gap-4" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="squelette size-11 shrink-0 !rounded-pastille" />
            <div className="flex-1">
              <div className="squelette mb-3 h-4 w-40" />
              <div className="squelette mb-2 h-5 w-full" />
              <div className="squelette h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
