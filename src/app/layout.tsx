import type { Metadata } from "next";
import { Cinzel, Spectral, Creepster, Nosifer, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import VersionCheck from "@/components/site/VersionCheck";

// Gerçek site kimliği: Cinzel (başlık), Spectral (gövde), Creepster (korku aksanı),
// Nosifer (kan damlayan cadı slogani)
const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const spectral = Spectral({
  variable: "--font-spectral",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const creepster = Creepster({
  variable: "--font-creepster",
  subsets: ["latin"],
  weight: "400",
});

// kan damlayan yazı fontu — cadı sloganı için; latin-ext Türkçe harfleri (ğ, ş, ı) kapsar
const nosifer = Nosifer({
  variable: "--font-nosifer",
  subsets: ["latin", "latin-ext"],
  weight: "400",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Alkarısı Korku Evi — Korkularınla Yüzleş",
  description:
    "Isparta'nın 300 yıllık efsanesi kapında. Alkarısı Korku Evi'nde kaçış oyununa katıl, falını baktır, tılsımını ve ipucu hakkını kap. Rezervasyon açık.",
  keywords: [
    "Alkarısı",
    "korku evi",
    "Isparta korku evi",
    "escape room",
    "kaçış oyunu",
    "fal",
    "mini oyun",
  ],
  authors: [{ name: "Alkarısı Korku Evi" }],
  // ikonlar dosya kuralıyla gelir: src/app/favicon.ico · icon.png · apple-icon.png
  // (kaynak: public/images/logo.png — kırmızı maskesi)
  openGraph: {
    title: "Alkarısı Korku Evi — Korkularınla Yüzleş",
    description:
      "Mini kaçış oyununu çöz → 1 ücretsiz ipucu hakkı kazan. Fal bak → +3 dk ek süre tılsımı.",
    siteName: "Alkarısı Korku Evi",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body
        className={`${cinzel.variable} ${spectral.variable} ${creepster.variable} ${nosifer.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <VersionCheck />
        <Toaster position="top-center" richColors theme="dark" />
      </body>
    </html>
  );
}
