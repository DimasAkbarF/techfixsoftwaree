import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedServices } from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { ServiceCatalog } from "./service-catalog";
import { JsonLd } from "@/components/seo/json-ld";
import { BRAND_PROFILES } from "@/lib/brands";
import { breadcrumb, leadParagraph, pageSeo } from "@/lib/seo";
import { IconArrowRight } from "@tabler/icons-react";

// ISR: katalog di-cache 5 menit; admin memanggil revalidatePath("/services") saat data berubah.
export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Layanan — TechFixSoftware",
  description:
    "Katalog jasa servis software Android: root Magisk/KernelSU, unbrick EDL 9008, fix bootloop, custom ROM, UBL, dan flash firmware.",
  path: "/services",
});

export default async function ServicesCatalogPage() {
  const rawServices = await getPublishedServices();
  // Kirim hanya field ringkas ke klien agar payload RSC /services sangat kecil.
  const services = rawServices.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    category: s.category,
    summary: leadParagraph(s.description),
    priceFromLabel: s.priceFromLabel,
    icon: s.icon,
  }));

  return (
    <div className="page-canvas min-h-screen">
      <PublicHeader active="katalog" />

      <section className="page-header">
        <div className="relative z-[1] mx-auto max-w-[1200px] px-4 py-10">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-white">
            Layanan servis software Android
          </h1>
          <p className="mt-2 max-w-2xl text-base text-white/75">
            Solusi teknis penanganan bootloop, brick, stuck logo, flashing ROM, root, dan downgrade.
            Harga tidak dipajang pasti; hanya kesepakatan langsung via konsultasi WhatsApp mulai dari Rp50.000.
          </p>
          <Link
            href="/cara-kerja"
            prefetch={true}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6EE7B7] hover:underline"
          >
            Cara kerja layanan
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <main id="main" className="max-w-[1200px] mx-auto px-4 py-10">
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Katalog Layanan", path: "/services" },
          ])}
        />

        <ServiceCatalog services={services} />

        <section className="mt-12 border-t border-[var(--color-border)] pt-8">
          <div className="mb-4">
            <h2 className="font-heading text-xl font-bold text-[var(--color-primary)]">
              Layanan Berdasarkan Merek Android
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Pilih panduan dan cakupan penanganan software sesuai chipset serta merek perangkat Anda.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {BRAND_PROFILES.map((brand) => (
              <Link
                key={brand.slug}
                href={`/merek/${brand.slug}`}
                className="group flex items-center justify-between rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm font-semibold text-[var(--color-primary)] transition-colors hover:border-[var(--color-accent)]"
              >
                <span>{brand.shortName}</span>
                <IconArrowRight className="h-4 w-4 shrink-0 text-[var(--color-muted)] group-hover:text-[var(--color-accent)]" />
              </Link>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
