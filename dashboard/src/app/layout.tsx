import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

import { Footer } from "@/components/footer";
import { MobileNav } from "@/components/mobile-nav";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space", display: "swap" });
const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://bioprocess-digital-twin.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "BioNsight · Bioprocess Digital Twin",
    template: "%s · BioNsight",
  },
  description:
    "A mechanistic E. coli fed-batch digital twin: Monod growth, acetate overflow, oxygen transfer, process design search, sensitivity and synthetic fault detection. Research and teaching use only.",
  keywords: [
    "bioprocess",
    "digital twin",
    "E. coli",
    "fed-batch",
    "Monod kinetics",
    "oxygen transfer",
    "biomanufacturing",
    "anomaly detection",
  ],
  authors: [{ name: "Khaled Ben Taieb" }],
  openGraph: {
    type: "website",
    url: appUrl,
    title: "BioNsight · Bioprocess Digital Twin",
    description:
      "Calibrated growth and acetate kinetics, oxygen transfer, design search and fault detection in one auditable bioprocess workspace.",
    siteName: "BioNsight",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "BioNsight — a mechanistic bioprocess digital twin.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BioNsight · Bioprocess Digital Twin",
    description: "Calibrated kinetics, oxygen transfer, design search and synthetic fault detection.",
    images: ["/og.png"],
  },
  icons: { icon: "/icon.svg" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#eef3f0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${space.variable} ${plex.variable}`}>
      <body>
        <div className="relative z-10 flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pb-14">{children}</main>
            <Footer />
          </div>
        </div>
        <MobileNav />
      </body>
    </html>
  );
}
