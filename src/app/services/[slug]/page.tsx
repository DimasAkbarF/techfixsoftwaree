import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicSiteSetting,
  getPublishedArticles,
  getPublishedServiceBySlug,
  getPublishedServices,
} from "@/lib/public-data";
import { pickRelatedArticlesForService } from "@/lib/related-content";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, clip, leadParagraph, pageSeo } from "@/lib/seo";
import { parseArticleBlocks } from "@/lib/article-blocks";
import { ContentBlocks } from "@/components/public/content-blocks";
import { SERVICE_GEO_BLOCKS } from "@/lib/service-geo";
import { SITE_URL } from "@/lib/site";
import { ServiceIcon } from "@/components/common/service-icon";
import { ConsultationForm } from "@/components/public/consultation-form";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import {
  IconChevronDown,
  IconChevronRight,
  IconAlertTriangle,
  IconUsb,
  IconCheck,
  IconInfoCircle,
  IconArrowRight,
} from "@tabler/icons-react";

// ISR: cache 5 menit; admin memanggil revalidatePath/revalidateTag saat konten berubah.
export const revalidate = 300;

// Slug yang sudah ada di-prerender saat build; slug baru dibuat on-demand lalu di-cache.
export async function generateStaticParams() {
  const services = await getPublishedServices();
  return services.map((service) => ({ slug: service.slug }));
}

// Judul exact-match (<=60 karakter) agar selaras dengan kueri pencari jasa tanpa terpotong di SERP.
const SERVICE_SEO_TITLES: Record<string, string> = {
  "root-android": "Jasa Root Android Remote (Magisk/KernelSU) — TechFixSoftware",
  unbrick: "Jasa Unbrick Android EDL 9008 & Mati Total — TechFixSoftware",
  "custom-rom": "Jasa Pasang Custom ROM Remote Mulai Rp50rb — TechFix",
  "fix-bootloop": "Jasa Fix Bootloop & Stuck Logo Android — TechFixSoftware",
  "unlock-bootloader": "Jasa Unlock Bootloader (UBL) Android — TechFixSoftware",
  "flash-firmware": "Jasa Flash Firmware Android Resmi Remote — TechFixSoftware",
  recovery: "Jasa Pasang TWRP & OrangeFox Android — TechFixSoftware",
  "software-repair": "Jasa Perbaikan Software Android Remote — TechFixSoftware",
  "bypass-frp": "Jasa Bypass FRP Akun Google Android Remote — TechFix",
  "downgrade-android": "Jasa Downgrade Android Remote & Cek ARB — TechFix",
};

// Tanpa ini semua halaman layanan mewarisi title/description root yang sama.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublishedServiceBySlug(slug);

  if (!service) return {};

  return pageSeo({
    title: SERVICE_SEO_TITLES[service.slug] ?? `Jasa ${service.name} Android — TechFixSoftware`,
    description: clip(leadParagraph(service.description)),
    path: `/services/${service.slug}`,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [service, siteSetting, allArticles] = await Promise.all([
    getPublishedServiceBySlug(slug),
    getPublicSiteSetting(),
    getPublishedArticles(),
  ]);

  if (!service) {
    notFound();
  }

  const relatedArticles = pickRelatedArticlesForService(service, allArticles, 3);

  const whatsappConfigured = Boolean(
    siteSetting?.whatsappNumber && siteSetting.whatsappNumber.trim().length > 0
  );

  // Harga hanya dinyatakan kalau labelnya memang memuat angka — jangan mengarang.
  const minPrice = service.priceFromLabel.match(/Rp\s?([\d.]+)/)?.[1]?.replace(/\./g, "");
  const serviceUrl = `${SITE_URL}/services/${service.slug}`;

  // Deskripsi berisi paragraf pembuka + bagian detail (heading, bullet, Q&A).
  const descriptionBlocks = parseArticleBlocks(service.description);
  const [leadBlock, ...detailBlocks] = descriptionBlocks;
  const lead = leadBlock?.type === "p" ? leadBlock.text : leadParagraph(service.description);

  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.category,
    description: leadParagraph(service.description),
    provider: { "@id": `${SITE_URL}/#business` },
    areaServed: [{ "@type": "Country", "name": "Indonesia" }],
    url: serviceUrl,
    ...(minPrice
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "IDR",
            availability: "https://schema.org/InStock",
            url: serviceUrl,
            priceSpecification: {
              "@type": "PriceSpecification",
              minPrice,
              priceCurrency: "IDR",
            },
          },
        }
      : {}),
  };

  const breadcrumbLd = breadcrumb([
    { name: "Beranda", path: "/" },
    { name: "Katalog Layanan", path: "/services" },
    { name: service.name, path: `/services/${service.slug}` },
  ]);

  const geoBlock = SERVICE_GEO_BLOCKS[service.slug];
  const faqLd =
    geoBlock && geoBlock.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: geoBlock.faqs.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }
      : null;

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="katalog" overlay />

      <section className="page-hero-dark band-rounded-b relative pt-28 pb-14 lg:pt-36 lg:pb-20">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(120deg, rgba(11,18,32,0.96) 0%, rgba(11,18,32,0.88) 60%, rgba(15,118,110,0.45) 100%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 lg:px-8">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-white/70">
            <Link href="/" className="hover:text-[#2DD4BF]">
              Beranda
            </Link>
            <IconChevronRight className="h-3.5 w-3.5 text-white/40" />
            <Link href="/services" className="hover:text-[#2DD4BF]">
              Katalog Layanan
            </Link>
            <IconChevronRight className="h-3.5 w-3.5 text-white/40" />
            <span className="font-medium text-white">{service.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              <ServiceIcon name={service.icon} className="h-7 w-7 text-[#2DD4BF]" />
            </div>
            <div>
              <span className="inline-block rounded-full border border-[#2DD4BF]/30 bg-[#0F766E]/30 px-3.5 py-0.5 text-xs font-semibold text-[#2DD4BF]">
                {service.category}
              </span>
              <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-white md:text-4xl">
                {geoBlock?.h1Title ?? service.name}
              </h1>
            </div>
          </div>
        </div>
      </section>

      <main id="main" className="mx-auto max-w-[1200px] px-4 py-12 lg:px-8 lg:py-16">
        <JsonLd data={serviceLd} />
        <JsonLd data={breadcrumbLd} />
        {faqLd && <JsonLd data={faqLd} />}

        {/* Split 8 / 4 Layout (DESIGN.md §6) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Content (Col 8/12) */}
          <div className="lg:col-span-8 space-y-8">
            <div className="border-b border-[var(--color-border)] pb-6">
              <p className="text-base text-[var(--color-muted)] leading-relaxed mt-4">
                {lead}
              </p>

              {geoBlock && (
                <p className="mt-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-4 text-sm leading-relaxed text-[var(--color-fg)]">
                  {geoBlock.quickSummary}
                </p>
              )}

              {/* Ringkasan fakta terstruktur untuk pembaca, Google, dan Answer Engine */}
              <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="uppercase tracking-wider text-[var(--color-muted)]">Biaya awal</dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-[var(--color-primary)]">
                    {service.priceFromLabel}
                  </dd>
                </div>
                <div>
                  <dt className="uppercase tracking-wider text-[var(--color-muted)]">Metode servis</dt>
                  <dd className="mt-1 font-medium text-[var(--color-fg)]">
                    Remote / perjanjian tanpa toko fisik
                  </dd>
                </div>
                <div>
                  <dt className="uppercase tracking-wider text-[var(--color-muted)]">Persetujuan harga</dt>
                  <dd className="mt-1 font-medium text-[var(--color-fg)]">
                    Disepakati via WhatsApp sebelum proses
                  </dd>
                </div>
              </dl>
            </div>

            {/* Gejala Kerusakan */}
            {service.symptoms && service.symptoms.length > 0 && (
              <div className="border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-6 rounded-[var(--radius)] space-y-3">
                <div className="flex items-center gap-2 text-[var(--color-primary)] font-heading text-base font-semibold">
                  <IconAlertTriangle className="w-5 h-5 text-[var(--color-warning)]" />
                  <h2>Gejala Kerusakan yang Ditangani</h2>
                </div>
                <ul className="space-y-2.5 pt-2">
                  {service.symptoms.map((symptom, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[var(--color-fg)]">
                      <IconCheck className="w-4 h-4 text-[var(--color-success)] shrink-0 mt-0.5" />
                      <span>{symptom}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Persiapan Pelanggan (DEC-001) */}
            {service.preparation && service.preparation.length > 0 && (
              <div className="border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-6 rounded-[var(--radius)] space-y-3">
                <div className="flex items-center gap-2 text-[var(--color-primary)] font-heading text-base font-semibold">
                  <IconUsb className="w-5 h-5 text-[var(--color-accent)]" />
                  <h2>Persiapan Pelanggan (Sebelum Konsultasi / Servis)</h2>
                </div>
                <p className="text-xs text-[var(--color-muted)]">
                  Untuk servis offline rumahan atau remote, pastikan Anda menyiapkan kelengkapan berikut:
                </p>
                <ul className="space-y-2.5 pt-2">
                  {service.preparation.map((prep, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[var(--color-fg)] font-medium">
                      <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] shrink-0 mt-2" />
                      <span>{prep}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Detail layanan dari konten panjang di DB (heading, bullet, Q&A) */}
            {detailBlocks.length > 0 && (
              <section className="border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-6 rounded-[var(--radius)]">
                <ContentBlocks blocks={detailBlocks} />
              </section>
            )}

            {/* Tabel perbandingan metode untuk Answer Engine & kejelasan teknis */}
            {geoBlock?.comparisonTable && (
              <section className="space-y-3">
                <div>
                  <h2 className="font-heading text-base font-bold text-[var(--color-primary)]">
                    {geoBlock.comparisonTable.title}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--color-muted)]">
                    {geoBlock.comparisonTable.caption}
                  </p>
                </div>
                <div className="overflow-x-auto rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-surface)]/85">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]/60 text-[var(--color-primary)]">
                        {geoBlock.comparisonTable.columns.map((col) => (
                          <th key={col} scope="col" className="px-4 py-3 font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-fg)]">
                      {geoBlock.comparisonTable.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell, idx) => (
                            <td
                              key={`${row[0]}-${idx}`}
                              className={idx === 0 ? "px-4 py-3 font-semibold text-[var(--color-primary)]" : "px-4 py-3"}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Pertanyaan Umum khusus layanan (selaras 1:1 dengan JSON-LD FAQPage) */}
            {geoBlock && geoBlock.faqs.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-heading text-base font-bold text-[var(--color-primary)]">
                  Pertanyaan Umum {service.name}
                </h2>
                <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {geoBlock.faqs.map((item) => (
                    <details key={item.question} className="group py-3.5">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[var(--color-primary)]">
                        <span>{item.question}</span>
                        <IconChevronDown className="h-4 w-4 shrink-0 text-[var(--color-muted)] transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
                        {item.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {/* Aturan Alur & Informasi Rumahan (DEC-002) */}
            <section className="border border-[var(--color-border)] bg-[var(--color-surface)]/75 p-5 rounded-[var(--radius)] text-xs text-[var(--color-muted)] space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[var(--color-primary)] text-sm">
                <IconInfoCircle className="w-4 h-4 text-[var(--color-accent)]" />
                <h2 className="font-heading text-sm font-semibold text-[var(--color-primary)]">
                  Alur Servis TechFixSoftware (Rumahan &amp; Perjanjian WhatsApp)
                </h2>
              </div>
              <p className="leading-relaxed">
                TechFixSoftware tidak memiliki toko fisik. Setelah Anda mengirimkan form konsultasi di samping,
                Anda akan langsung diarahkan ke chat WhatsApp resmi admin untuk negosiasi kesepakatan harga
                dan pembuatan janji temu.{" "}
                <Link href="/cara-kerja" className="font-semibold text-[var(--color-secondary)] hover:underline">
                  Lihat cara kerja layanan lengkap
                </Link>
                .
              </p>
            </section>

            {/* Tautan internal ke panduan relevan (SEO H5 & topical cluster) */}
            {relatedArticles.length > 0 && (
              <section className="space-y-3 pt-2">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-heading text-base font-bold text-[var(--color-primary)]">
                    Panduan &amp; Artikel Terkait
                  </h2>
                  <Link
                    href="/articles"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-secondary)] hover:underline"
                  >
                    Semua artikel
                    <IconArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                  {relatedArticles.map((article) => (
                    <li key={article.id}>
                      <Link
                        href={`/articles/${article.slug}`}
                        className="group flex items-center justify-between gap-4 py-3 text-sm font-medium text-[var(--color-primary)] hover:underline"
                      >
                        <span>{article.title}</span>
                        <IconArrowRight className="w-4 h-4 shrink-0 text-[var(--color-muted)] group-hover:text-[var(--color-accent)]" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Sticky Consultation Panel (Col 4/12) */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-4 rounded-[var(--radius)] flex items-center justify-between">
              <div>
                <div className="text-xs text-[var(--color-muted)] uppercase tracking-wider">
                  Estimasi Biaya
                </div>
                <div className="text-base font-bold font-mono text-[var(--color-primary)]">
                  {service.priceFromLabel}
                </div>
              </div>
              <span className="text-[11px] text-[var(--color-muted)] text-right max-w-[130px] leading-tight">
                *Harga pasti disepakati di WhatsApp
              </span>
            </div>

            <ConsultationForm
              serviceId={service.id}
              serviceName={service.name}
              whatsappConfigured={whatsappConfigured}
              whatsappNumber={siteSetting?.whatsappNumber ?? null}
              headingAs="h2"
            />
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
