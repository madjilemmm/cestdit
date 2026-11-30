import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
