import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: `Kebijakan Privasi — ${SITE_NAME}`,
  description:
    "Kebijakan privasi TechFixSoftware mengenai keamanan sesi remote PC (AnyDesk/TeamViewer), data konsultasi WhatsApp, dan perlindungan data perangkat pelanggan.",
  path: "/privasi",
});

export default function PrivasiPage() {
  return (
    <div className="page-canvas min-h-screen">
      <PublicHeader />

      <section className="page-header">
        <div className="relative z-[1] mx-auto max-w-[900px] px-4 py-10 lg:px-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-white">
            Kebijakan Privasi {SITE_NAME}
          </h1>
          <p className="mt-2 text-base leading-relaxed text-white/75">
            Komitmen kami dalam menjaga kerahasiaan data perangkat, informasi konsultasi, dan
            keamanan akses remote desktop selama proses servis software Android berlangsung.
          </p>
        </div>
      </section>

      <main id="main" className="mx-auto max-w-[900px] space-y-8 px-4 py-10 text-sm leading-relaxed text-[var(--color-fg)] lg:px-8">
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Kebijakan Privasi", path: "/privasi" },
          ])}
        />

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
            1. Data yang Dikumpulkan Saat Konsultasi
          </h2>
          <p>
            Ketika Anda mengisi form konsultasi atau menghubungi kami via WhatsApp, kami hanya
            mencatat informasi yang relevan untuk penanganan teknis: nama panggilan, nomor WhatsApp,
            merek/tipe perangkat Android, serta kronologi keluhan software. Data tersebut dipakai
            semata-mata untuk diagnosa, penjadwalan, dan pelacakan status tiket servis.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
            2. Keamanan &amp; Transparansi Sesi Remote Desktop
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-[var(--color-muted)]">
            <li>
              Seluruh sesi remote (AnyDesk, UltraViewer, atau TeamViewer) hanya aktif atas izin
              eksplisit Anda dan berjalan secara real-time di layar komputer Anda.
            </li>
            <li>
              Anda dapat memantau seluruh pergerakan kursor, jendela perintah (Fastboot/ADB/Odin/EDL),
              dan menghentikan koneksi remote kapan saja.
            </li>
            <li>
              Teknisi tidak membuka, menyalin, atau mengakses folder pribadi (foto, dokumen, browser
              password, atau akun perbankan) di luar folder firmware dan tool flashing yang disepakati.
            </li>
            <li>
              Setelah sesi selesai, Anda disarankan menutup aplikasi remote desktop agar akses tidak
              lagi aktif.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
            3. Dokumentasi Testimoni &amp; Penghapusan Data
          </h2>
          <p>
            Tangkapan layar bukti keberhasilan servis hanya dipublikasikan tanpa menampilkan nomor
            pribadi atau data sensitif pelanggan. Anda dapat meminta penghapusan riwayat data tiket
            konsultasi kapan saja melalui halaman{" "}
            <Link href="/kontak" className="font-semibold text-[var(--color-primary)] underline">
              Kontak &amp; Konsultasi
            </Link>
            .
          </p>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
