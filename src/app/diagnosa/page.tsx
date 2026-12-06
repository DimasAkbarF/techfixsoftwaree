import type { Metadata } from "next";
import { getPublicSiteSetting } from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { QuickDiagnosis } from "@/components/public/quick-diagnosis";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Diagnosa Cepat — TechFixSoftware",
  description:
    "Cek gejala HP Android Anda dalam 3 klik untuk rekomendasi layanan, estimasi risiko data, dan panduan persiapan sebelum konsultasi.",
  path: "/diagnosa",
});

export default async function DiagnosaPage() {
  const setting = await getPublicSiteSetting();

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="diagnosa" overlay />

      <PageHero
        eyebrow="3 Langkah Singkat"
        title="Diagnosa Cepat Kendala HP Android"
        description="Bingung apakah HP Anda termasuk bootloop, brick, atau perlu flashing? Pilih merek, gejala, dan ketersediaan PC untuk melihat rekomendasi penanganan sebelum chat WhatsApp."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Diagnosa Cepat" },
        ]}
      />

      <main id="main" className="mx-auto max-w-[1200px] px-4 py-14 lg:px-8 lg:py-20">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: `Diagnosa Cepat — ${SITE_NAME}`,
            url: `${SITE_URL}/diagnosa`,
            isPartOf: { "@id": `${SITE_URL}/#website` },
            about: { "@id": `${SITE_URL}/#business` },
          }}
        />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Diagnosa Cepat", path: "/diagnosa" },
          ])}
        />

        <QuickDiagnosis
          whatsappNumber={setting?.whatsappNumber ?? null}
          minPriceLabel={setting?.minPriceLabel || "mulai dari Rp50.000"}
        />
      </main>

      <PublicFooter />
    </div>
  );
}
