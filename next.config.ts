import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
  },
  experimental: {
    // Impor ikon per-simbol, bukan seluruh paket, agar bundle klien kecil.
    optimizePackageImports: ["@tabler/icons-react"],
    inlineCss: true,
    // Cache Router RSC 120s (dinamis) & 300s (statis/ISR, selaras revalidate=300) agar
    // perpindahan halaman di browser berlangsung ~5-20ms dari memori tanpa tunggu jaringan.
    staleTimes: {
      dynamic: 120,
      static: 300,
    },
  },
  webpack(config, { dev, isServer }) {
    // Next.js 15.5.29 tidak sengaja menyertakan ~217 kB next-devtools (100% unused di production).
    if (!dev && !isServer) {
      config.resolve = config.resolve || {};
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        "next/dist/compiled/next-devtools": false,
      };
    }
    return config;
  },
  async redirects() {
    return [
      // Pemulihan 100% ranking URL lama yang masih terindeks di Google Search Console
      { source: "/about", destination: "/tentang", permanent: true },
      { source: "/how-it-works", destination: "/cara-kerja", permanent: true },
      { source: "/remote-guide", destination: "/cara-kerja", permanent: true },
      { source: "/faq", destination: "/#faq", permanent: true },
      { source: "/terms", destination: "/ketentuan", permanent: true },
      { source: "/privacy", destination: "/privasi", permanent: true },
      { source: "/privacy-policy", destination: "/privasi", permanent: true },
      { source: "/contact", destination: "/kontak", permanent: true },
      { source: "/disclaimer", destination: "/ketentuan", permanent: true },
      { source: "/categories", destination: "/services", permanent: true },
      { source: "/categories/:slug", destination: "/services/:slug", permanent: true },
      {
        source: "/guides/cara-mengatasi-hp-xiaomi-bootloop-stuck-logo-mi",
        destination: "/merek/xiaomi-poco",
        permanent: true,
      },
      {
        source: "/guides/cara-mengatasi-hp-samsung-stuck-di-logo",
        destination: "/articles/cara-mengatasi-hp-samsung-stuck-di-logo",
        permanent: true,
      },
      {
        source: "/guides/soft-brick-vs-hard-brick-perbedaan-dan-solusi",
        destination: "/articles/soft-brick-vs-hard-brick-perbedaan-dan-solusi",
        permanent: true,
      },
      { source: "/guides", destination: "/articles", permanent: true },
      { source: "/guides/:slug", destination: "/articles", permanent: true },
      // Penyelamatan 16 URL artikel lama (815 tayangan / 19 klik di GSC) agar tidak jatuh ke 404
      {
        source: "/articles/cara-mengatasi-error-dm-verity-corruption-android",
        destination: "/services/fix-bootloop",
        permanent: true,
      },
      {
        source: "/articles/cara-mengatasi-brom-mode-dan-vcom-driver-hp-mediatek",
        destination: "/services/unbrick",
        permanent: true,
      },
      {
        source: "/articles/cara-backup-partisi-imei-efs-nvram-sebelum-flashing",
        destination: "/services/flash-firmware",
        permanent: true,
      },
      {
        source: "/articles/magisk-vs-kernelsu-vs-apatch-perbandingan-root-modern",
        destination: "/articles/kernelsu-next-vs-apatch-vs-magisk-root-android",
        permanent: true,
      },
      {
        source: "/articles/apakah-flash-firmware-menghapus-data-hp",
        destination: "/services/flash-firmware",
        permanent: true,
      },
      {
        source: "/articles/apakah-root-android-aman",
        destination: "/services/root-android",
        permanent: true,
      },
      {
        source: "/articles/mengatasi-hp-mati-total-tidak-bisa-charge-karena-software",
        destination: "/services/unbrick",
        permanent: true,
      },
      {
        source: "/articles/cara-mengatasi-hp-xiaomi-bootloop-stuck-logo-mi",
        destination: "/merek/xiaomi-poco",
        permanent: true,
      },
      {
        source: "/articles/cara-cek-bootloader-sudah-unlock-atau-belum",
        destination: "/services/unlock-bootloader",
        permanent: true,
      },
      {
        source: "/articles/kenapa-hp-restart-sendiri-setelah-update",
        destination: "/services/fix-bootloop",
        permanent: true,
      },
      {
        source: "/articles/custom-rom-manfaat-risiko-panduan",
        destination: "/services/custom-rom",
        permanent: true,
      },
      {
        source: "/articles/apakah-unlock-bootloader-menghapus-data",
        destination: "/services/unlock-bootloader",
        permanent: true,
      },
      {
        source: "/articles/mengatasi-hp-realme-dan-oppo-stuck-recovery-loop",
        destination: "/merek/realme-oppo",
        permanent: true,
      },
      {
        source: "/articles/apa-penyebab-hp-android-stuck-di-logo",
        destination: "/services/fix-bootloop",
        permanent: true,
      },
      {
        source: "/articles/apa-itu-mode-edl-9008-qualcomm-dan-kapan-digunakan",
        destination: "/services/unbrick",
        permanent: true,
      },
      {
        source: "/articles/cara-masuk-fastboot-dan-recovery-mode-semua-hp-android",
        destination: "/services/recovery",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://www.googletagmanager.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://utfs.io https://*.ufs.sh https://*.uploadthing.com https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com",
              "font-src 'self' data:",
              "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com https://uploadthing.com https://*.uploadthing.com https://*.ingest.uploadthing.com https://*.ufs.sh https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
              "frame-ancestors 'none'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "upgrade-insecure-requests",
            ].join("; "),
          },
        ],
      },
      {
        // Aset statis logo & bukti servis jarang berubah; :path+ agar tidak ikut meng-cache HTML /testimonials.
        source: "/testimonials/:path+",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/roms/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/brand/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
