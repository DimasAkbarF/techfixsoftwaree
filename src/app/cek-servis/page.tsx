import * as React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getPublicSiteSetting } from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { ServiceTracker } from "@/components/public/service-tracker";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Cek Status Servis — TechFixSoftware",
  description:
    "Pantau progres pengerjaan tiket servis software Android Anda secara real-time dengan kode tiket dan 4 digit terakhir nomor WA.",
  path: "/cek-servis",
});

export default async function CekServisPage() {
  const setting = await getPublicSiteSetting();

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="cek-servis" overlay />

      <PageHero
        eyebrow="Transparansi Pengerjaan"
        title="Cek Status Servis Anda"
        description="Masukkan kode tiket dari teknisi TechFixSoftware beserta 4 digit terakhir nomor WhatsApp untuk melihat progres terkini secara real-time."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Cek Status Servis" },
        ]}
      />

      <main id="main" className="mx-auto max-w-[1000px] space-y-12 px-4 py-14 lg:px-8 lg:py-20">
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Cek Status Servis", path: "/cek-servis" },
          ])}
        />

        <ServiceTracker whatsappNumber={setting?.whatsappNumber ?? null} />

        <section className="grid gap-6 border-t border-[#E2E8F0] pt-10 text-sm sm:grid-cols-2">
          <div className="rounded-2xl bg-[#F4F7F6] p-6">
            <h2 className="font-heading text-base font-bold text-[#0B1220]">
              Dari mana mendapatkan Kode Tiket?
            </h2>
            <p className="mt-2 leading-relaxed text-[#5B6576]">
              Kode tiket (6 karakter) diberikan otomatis oleh teknisi melalui WhatsApp setelah
              formulir konsultasi Anda kami terima.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F4F7F6] p-6">
            <h2 className="font-heading text-base font-bold text-[#0B1220]">
              Belum pernah mendaftar konsultasi?
            </h2>
            <p className="mt-2 leading-relaxed text-[#5B6576]">
              Gunakan{" "}
              <Link href="/diagnosa" className="font-semibold text-[#0F766E] hover:underline">
                Diagnosa Cepat
              </Link>{" "}
              untuk cek gejala HP Anda atau langsung isi formulir di{" "}
              <Link href="/#konsultasi" className="font-semibold text-[#0F766E] hover:underline">
                halaman Beranda
              </Link>
              .
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
