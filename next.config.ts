import type { NextConfig } from "next";
import { writeFileSync } from "fs";

// Her derleme için benzersiz kimlik: config yüklendiği anda üretilir ve
// public/build-id.json'a yazılır. İstemci bundle'ına NEXT_PUBLIC_BUILD_ID
// olarak gömülür; VersionCheck bileşeni canlıdaki dosyayla karşılaştırıp
// eski önbellekte kalmış sekmelere "Yeni sürüm" çubuğu gösterir.
// (prebuild'e gerek bırakmaz — Vercel npm lifecycle'ı atsa bile eşleşir.)
const buildId = `b${Date.now().toString(36)}`;
try {
  writeFileSync("./public/build-id.json", `${JSON.stringify({ id: buildId }, null, 2)}\n`);
} catch {
  // yazılamazsa (salt-okunur fs) VersionCheck sessizce devre dışı kalır
}

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId,
  },
  output: "standalone",
  poweredByHeader: false,
  compress: true,
  // Tip hataları artık build'i bozar (hatalar gizlenmez) — kod kalitesi için
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
  // Güvenlik başlıkları — tüm yollara uygulanır
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // X-Frame-Options SADECE production'da: geliştirme/önizleme ortamında
          // panel siteyi farklı origin'den iframe içinde gösterir; SAMEORIGIN o
          // zaman tarayıcının iframe'i reddetmesine (boş önizleme) yol açar.
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "X-Frame-Options", value: "SAMEORIGIN" }]
            : []),
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
      {
        // Sürüm kontrol dosyası asla önbelleğe alınmamalı; aksi halde eski sekmeler
        // yeni build-id'yi göremez veya tam tersi olur ve "yeni sürüm" döngüsü oluşur.
        source: "/build-id.json",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, max-age=0" },
          { key: "Pragma", value: "no-cache" },
        ],
      },
    ];
  },
  // SQLite veritabanını API lambda paketine dahil et (Vercel serverless için)
  outputFileTracingIncludes: {
    "/api/**": ["./db/custom.db"],
  },
};

export default nextConfig;
