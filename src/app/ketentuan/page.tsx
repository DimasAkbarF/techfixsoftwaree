import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: `Syarat & Ketentuan Layanan — ${SITE_NAME}`,
  description:
    "Syarat dan ketentuan layanan servis software Android remote TechFixSoftware: cakupan software vs hardware, tanggung jawab backup data, dan kesepakatan biaya.",
  path: "/ketentuan",
});

export default function KetentuanPage() {
  return (
    <div className="page-canvas min-h-screen">
      <PublicHeader />

      <section className="page-header">
        <div className="relative z-[1] mx-auto max-w-[900px] px-4 py-10 lg:px-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-white">
            Syarat &amp; Ketentuan Layanan
          </h1>
          <p className="mt-2 text-base leading-relaxed text-white/75">
            Ketentuan teknis, batasan cakupan pengerjaan software, dan tanggung jawab pencadangan
            data sebelum memulai servis di {SITE_NAME}.
          </p>
        </div>
      </section>

      <main id="main" className="mx-auto max-w-[900px] space-y-8 px-4 py-10 text-sm leading-relaxed text-[var(--color-fg)] lg:px-8">
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Syarat & Ketentuan", path: "/ketentuan" },
          ])}
        />

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
            1. Cakupan Layanan (Software vs Hardware)
          </h2>
          <p>
            TechFixSoftware hanya menangani permasalahan <strong>perangkat lunak (software)</strong>{" "}
            Android seperti bootloop, softbrick/hardbrick software, flashing firmware resmi, root
            Magisk/KernelSU/APatch, custom ROM, unlock bootloader, custom recovery, dan downgrade OS.
            Kerusakan fisik (IC eMMC/UFS rusak, CPU/motherboard korslet, baterai drop, atau konektor
            USB rusak) berada di luar cakupan pengerjaan remote.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
            2. Risiko Data &amp; Kewajiban Backup
          </h2>
          <p>
            Tindakan seperti Unlock Bootloader (UBL), flashing ulang firmware bersih, instalasi Custom
            ROM, dan pemulihan bootloop umumnya melakukan penghapusan partisi userdata (factory
            reset). Pelanggan bertanggung jawab mencadangkan foto, kontak, chat, dan file penting
            sebelum proses dimulai apabila perangkat masih dapat diakses.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
            3. Kepemilikan Sah Perangkat &amp; Kesepakatan Biaya
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-[var(--color-muted)]">
            <li>
              Layanan pemulihan akun (seperti FRP / lupa akun Google) hanya diberikan untuk perangkat
              milik sah pelanggan.
            </li>
            <li>
              Estimasi biaya awal mulai dari Rp50.000; nominal akhir selalu disepakati di muka via
              WhatsApp sebelum eksekusi dimulai.
            </li>
            <li>
              Untuk pertanyaan lebih lanjut, hubungi kami melalui halaman{" "}
              <Link href="/kontak" className="font-semibold text-[var(--color-primary)] underline">
                Kontak &amp; Konsultasi
              </Link>
              .
            </li>
          </ul>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
