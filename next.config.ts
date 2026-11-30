import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Moins de JavaScript à télécharger : on n'embarque que les icônes utilisées.
    optimizePackageImports: ["lucide-react"],
    // Revenir sur une page déjà vue est instantané (30 s) ; les actions rafraîchissent ce cache toutes seules.
    staleTimes: { dynamic: 30, static: 180 },
  },
  // La charte est lue par une route : on s'assure qu'elle est bien embarquée sur Vercel.
  outputFileTracingIncludes: { "/api/ressources/charte": ["./CHARTE-GRAPHIQUE.md"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Back-office privé : on demande aux moteurs de ne rien indexer.
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
