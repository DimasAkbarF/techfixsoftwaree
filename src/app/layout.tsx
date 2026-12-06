import type { Metadata } from "next";
import { Suspense } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans, Plus_Jakarta_Sans } from "next/font/google";
import { getPublicSiteSetting } from "@/lib/public-data";
import { SITE_AUTHOR, SITE_NAME, SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/seo/json-ld";
import { GoogleAnalytics } from "@/components/seo/google-analytics";
import { RouteProgress } from "@/components/common/route-progress";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

// Font di-self-host agar tidak ada request render-blocking ke fonts.googleapis.com.
const headingFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const sansFont = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const monoFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const DESCRIPTION =
  "Jasa root Android (Magisk/KernelSU), unbrick EDL 9008, fix bootloop, custom ROM & flash firmware secara remote. Konsultasi WA, mulai Rp50.000.";
const TITLE = "TechFixSoftware — Jasa Root, Unbrick & Fix Bootloop Android";
const OFFICIAL_SAME_AS = ["https://www.tiktok.com/@techfixsoftware.my.id"];

export const metadata: Metadata = {
  // Prasyarat canonical, OG image, dan JSON-LD agar URL-nya absolut.
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "servis software android",
    "jasa root android",
    "jasa unbrick android",
    "fix bootloop android",
    "flash firmware android",
    "install custom rom",
    "unlock bootloader",
    "downgrade android",
    "servis hp remote",
    "servis android rangkasbitung",
    "techfixsoftware",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    other: {
      "msvalidate.01": [
        "EC630AC9AE8193380276A1EB46EA62FE",
        "360890CDEE11ED8812C8D15ACA400FE4",
      ],
    },
  },
  icons: {
    icon: [
      { url: "/icons/icon-48x48.png?v=2", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-192x192.png?v=2", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/icons/icon-48x48.png?v=2",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/** Ubah nomor WhatsApp tersimpan (62…) jadi format E.164. */
function toE164(raw: string | null) {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "").replace(/^0/, "62");
  return digits.length >= 10 ? `+${digits}` : null;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const setting = await getPublicSiteSetting();
  const phone = toE164(setting?.whatsappNumber ?? null);

  const organization = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#business`,
        name: SITE_NAME,
        alternateName: "TechFix Software Indonesia",
        url: SITE_URL,
        logo: `${SITE_URL}/brand/techfix-software.png`,
        image: `${SITE_URL}/brand/techfix-software.png`,
        description:
          "Pusat jasa servis software Android remote terpercaya di Indonesia: mengatasi bootloop, hardbrick, stuck logo, flash firmware, root Magisk/KernelSU, custom ROM, unlock bootloader, dan downgrade OS tanpa perlu ke toko fisik.",
        disambiguatingDescription:
          "TechFixSoftware (techfixsoftware.web.id) adalah layanan jasa servis software Android jarak jauh (remote) di Indonesia untuk root, unbrick EDL 9008, fix bootloop, dan custom ROM—bukan kanal Telegram atau layanan pembersihan PC Windows.",
        areaServed: [
          { "@type": "Country", "name": "Indonesia" },
          { "@type": "City", "name": "Rangkasbitung" },
        ],
        priceRange: "Rp50.000+",
        currenciesAccepted: "IDR",
        paymentAccepted: "Bank Transfer, QRIS, E-Wallet",
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ],
            opens: "08:00",
            closes: "22:00",
          },
        ],
        knowsAbout: [
          "Jasa Servis Software Android",
          "Flash Firmware Android",
          "Perbaikan HP Bootloop dan Stuck Logo",
          "Unbrick Hardbrick EDL 9008",
          "Root Android Magisk KernelSU",
          "Install Custom ROM LineageOS PixelOS",
          "Unlock Bootloader UBL",
          "Bypass FRP Google Account",
          "Custom Recovery TWRP OrangeFox",
          "Downgrade OS Android",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Layanan Servis Software Android",
          itemListElement: [
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Perbaikan Bootloop & Stuck Logo",
                description: "Penanganan HP Android gagal booting atau nyangkut logo.",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Unbrick Android (Hardbrick/Softbrick)",
                description: "Pemulihan perangkat mati total via mode EDL atau Fastboot.",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Jasa Root Android & Modul",
                description: "Rooting aman via Magisk atau KernelSU.",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Pemasangan Custom ROM",
                description: "Upgrade performa dan sistem operasi terbaru untuk Android lawas.",
              },
            },
          ],
        },
        ...(phone ? { telephone: phone } : {}),
        sameAs: Array.from(
          new Set([
            ...OFFICIAL_SAME_AS,
            ...(process.env.NEXT_PUBLIC_SAME_AS_URLS
              ? process.env.NEXT_PUBLIC_SAME_AS_URLS.split(",")
                  .map((u) => u.trim())
                  .filter((u) => u.startsWith("https://"))
              : []),
          ])
        ),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: ["TechFix Software", "TechFix Software Indonesia"],
        inLanguage: "id-ID",
        publisher: { "@id": `${SITE_URL}/#business` },
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#author`,
        name: SITE_AUTHOR.name,
        url: `${SITE_URL}/tentang`,
        jobTitle: SITE_AUTHOR.role,
        description: SITE_AUTHOR.bio,
        worksFor: { "@id": `${SITE_URL}/#business` },
        sameAs: [
          "https://dimasakbar.xyz/",
          ...(process.env.NEXT_PUBLIC_AUTHOR_SAME_AS_URLS
            ? process.env.NEXT_PUBLIC_AUTHOR_SAME_AS_URLS.split(",")
                .map((u) => u.trim())
                .filter((u) => u.startsWith("https://"))
            : []),
        ],
        knowsAbout: [
          "Root Android",
          "Bootloop",
          "Unbrick EDL 9008",
          "Flash Firmware",
          "Custom ROM",
          "Custom Recovery",
        ],
      },
      {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#navigation`,
        name: "Navigasi Utama TechFixSoftware",
        itemListElement: [
          {
            "@type": "SiteNavigationElement",
            position: 1,
            name: "Layanan Kami",
            description:
              "Katalog jasa servis software Android: root Magisk/KernelSU, unbrick EDL 9008, fix bootloop, custom ROM, UBL, dan flash firmware.",
            url: `${SITE_URL}/services`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 2,
            name: "Kontak Kami",
            description:
              "Hubungi TechFixSoftware via WhatsApp atau form konsultasi servis software Android remote se-Indonesia, jam 08.00–22.00 WIB.",
            url: `${SITE_URL}/kontak`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 3,
            name: "Diagnosa Cepat",
            description:
              "Cek gejala kerusakan software Android dalam 3 klik untuk estimasi tindakan dan risiko data sebelum konsultasi.",
            url: `${SITE_URL}/diagnosa`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 4,
            name: "Cara Kerja",
            description:
              "Alur servis software Android remote via AnyDesk/USB dalam 4 tahap transparan: diagnosa WA, kesepakatan biaya, eksekusi, dan uji nyala.",
            url: `${SITE_URL}/cara-kerja`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 5,
            name: "Testimoni",
            description:
              "Dokumentasi bukti keberhasilan servis software Android remote (unbrick, bootloop, custom ROM, root) dan ulasan pelanggan asli.",
            url: `${SITE_URL}/testimonials`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 6,
            name: "Tentang Kami",
            description:
              "Profil TechFixSoftware dan teknisi Dimas Akbar: spesialis servis software Android remote se-Indonesia (Qualcomm, MediaTek, Samsung, Pixel).",
            url: `${SITE_URL}/tentang`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 7,
            name: "Artikel",
            description:
              "Panduan teknis penanganan bootloop, unbrick EDL/BROM, root Magisk/KernelSU, dan flashing Android.",
            url: `${SITE_URL}/articles`,
          },
          {
            "@type": "SiteNavigationElement",
            position: 8,
            name: "Cek Status Servis",
            description:
              "Pantau perkembangan pengerjaan servis software Android Anda secara real-time.",
            url: `${SITE_URL}/cek-servis`,
          },
        ],
      },
    ],
  };

  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${headingFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <body
        suppressHydrationWarning
        className="antialiased min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)]"
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius)] focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Lewati ke konten
        </a>
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <JsonLd data={organization} />
        {children}
        <GoogleAnalytics />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
