import { Navigation } from "@/components/Navigation";
import { exigerProfil } from "@/lib/profil";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const profil = await exigerProfil();
  return (
    <div className="min-h-dvh">
      <Navigation
        nom={profil.nom?.trim() || profil.email.split("@")[0]}
        email={profil.email}
        estAdmin={profil.role === "admin"}
      />
      <main className="zone-sure-bas px-4 py-8 sm:px-8 lg:ml-[288px] lg:px-8 lg:py-10">
        <div className="mx-auto max-w-[1120px]">{children}</div>
      </main>
    </div>
  );
}
