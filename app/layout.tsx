import type { Metadata, Viewport } from "next";
import { inter, titan } from "@/lib/police";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "C'est dit. — back-office", template: "%s · C'est dit." },
  description: "Espace interne de l'équipe C'est dit.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#F5F1E8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${titan.variable} ${inter.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
