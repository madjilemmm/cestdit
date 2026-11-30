/** Tampon de verdict / de confirmation : coins 28 px, bordure épaisse, incliné -8°. */
export function Tampon({
  children,
  ton = "menthe",
  animer = true,
}: {
  children: React.ReactNode;
  ton?: "menthe" | "orange";
  animer?: boolean;
}) {
  const fond = ton === "menthe" ? "bg-vert-menthe" : "bg-orange-tampon";
  return (
    <span
      className={`${fond} ${animer ? "anim-tampon" : ""} font-display inline-block rounded-tampon border-[3px] border-encre px-4 py-2 text-[18px] leading-none text-encre`}
      style={{ transform: "rotate(var(--rotation-tampon))" }}
    >
      {children}
    </span>
  );
}
