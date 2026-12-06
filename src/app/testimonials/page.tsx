import * as React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPublishedTestimonials } from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import { TelegramSecurityNotice } from "@/components/public/telegram-security-notice";
import { TESTIMONIAL_TELEGRAM_LINKS } from "@/lib/testimonial-sources";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import {
  IconArrowRight,
  IconBrandTelegram,
  IconExternalLink,
  IconStarFilled,
  IconDeviceMobile,
  IconShieldCheck,
} from "@tabler/icons-react";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Testimoni & Bukti Servis — TechFixSoftware",
  description:
    "Dokumentasi bukti keberhasilan servis software Android remote (unbrick, bootloop, custom ROM, root) dan ulasan pelanggan asli TechFixSoftware.",
  path: "/testimonials",
});

export default async function TestimonialsPublicPage() {
  const testimonials = await getPublishedTestimonials();
  const documented = testimonials.filter((item) => item.imageUrl);
  const quoted = testimonials.filter((item) => !item.imageUrl);

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="testimoni" overlay />

      <PageHero
        eyebrow="Bukti Pengerjaan Nyata"
        title="Testimoni & Bukti Servis Pelanggan"
        description="Ulasan dan dokumentasi kasus asli dari pelanggan yang perangkatnya berhasil dipulihkan oleh TechFixSoftware secara remote maupun tatap muka."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Testimoni" },
        ]}
      />

      <main id="main">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `Testimoni & Bukti Servis — ${SITE_NAME}`,
            url: `${SITE_URL}/testimonials`,
            isPartOf: { "@id": `${SITE_URL}/#website` },
            about: { "@id": `${SITE_URL}/#business` },
          }}
        />
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Testimoni", path: "/testimonials" },
          ])}
        />

        <section className="mx-auto max-w-[1200px] space-y-12 px-4 py-14 lg:px-8 lg:py-20">
          <TelegramSecurityNotice variant="full" />

          {testimonials.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-[#F4F7F6] p-12 text-center">
              <h2 className="mb-1 font-heading text-lg font-bold text-[#0B1220]">
                Belum ada testimoni yang dipublikasikan
              </h2>
              <p className="mx-auto mb-5 max-w-sm text-sm text-[#5B6576]">
                Testimoni akan ditambahkan oleh admin setelah perbaikan perangkat diselesaikan.
              </p>
              <Link href="/services" className="btn-pill-outline-teal">
                Lihat Katalog Layanan
              </Link>
            </div>
          ) : (
            <div className="space-y-16">
              {documented.length > 0 && (
                <div>
                  <div className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                      Terverifikasi
                    </p>
                    <h2 className="mt-1 font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
                      Dokumentasi Kasus Servis
                    </h2>
                    <p className="mt-1 text-sm text-[#5B6576]">
                      Tangkapan layar dari pelanggan setelah perangkat selesai ditangani.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {documented.map((testi) => {
                      const tgSource = testi.imageUrl
                        ? TESTIMONIAL_TELEGRAM_LINKS[testi.imageUrl]
                        : undefined;
                      return (
                        <figure
                          key={testi.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                        >
                          <a
                            href={testi.imageUrl!}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center overflow-hidden rounded-xl border border-[#1E293B] bg-[#0B1220]"
                          >
                            {testi.imageUrl!.startsWith("/") ? (
                              <Image
                                src={testi.imageUrl!}
                                alt={`Bukti servis ${testi.deviceType}`}
                                width={640}
                                height={800}
                                loading="lazy"
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                className="h-[380px] w-full object-contain transition-transform duration-300 hover:scale-[1.02]"
                              />
                            ) : (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={testi.imageUrl!}
                                alt={`Bukti servis ${testi.deviceType}`}
                                width={640}
                                height={800}
                                loading="lazy"
                                decoding="async"
                                className="h-[380px] w-full object-contain transition-transform duration-300 hover:scale-[1.02]"
                              />
                            )}
                          </a>
                          <figcaption className="flex flex-1 flex-col gap-1.5 pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">
                              <span className="inline-flex items-center gap-1.5">
                                <IconShieldCheck className="h-4 w-4" />
                                <span>Bukti Servis Asli</span>
                              </span>
                              {tgSource && (
                                <span className="font-mono text-[11px] font-medium normal-case text-[#5B6576]">
                                  {tgSource.dateLabel}
                                </span>
                              )}
                            </div>
                            <div className="font-heading text-base font-bold text-[#0B1220]">
                              {testi.deviceType}
                            </div>
                            <p className="text-sm leading-relaxed text-[#5B6576]">{testi.review}</p>
                            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                              <a
                                href={testi.imageUrl!}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1220] hover:text-[#0F766E] hover:underline"
                              >
                                <span>Perbesar Foto</span>
                                <IconExternalLink className="h-3.5 w-3.5" />
                              </a>
                              {tgSource && (
                                <a
                                  href={tgSource.url}
                                  target="_blank"
                                  rel="noopener noreferrer nofollow"
                                  className="inline-flex items-center gap-1 rounded-full bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#CCFBF1]"
                                >
                                  <IconBrandTelegram className="h-3.5 w-3.5" />
                                  <span>Arsip Post #{tgSource.postId}</span>
                                </a>
                              )}
                            </div>
                          </figcaption>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              )}

              {quoted.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F766E]">
                    Ulasan Pelanggan
                  </p>
                  <h2 className="mt-1 mb-6 font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
                    Kata Pelanggan Setelah Selesai
                  </h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {quoted.map((testi) => (
                      <blockquote
                        key={testi.id}
                        className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F4F7F6] p-7"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-0.5 text-[#0F766E]">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <IconStarFilled
                                  key={star}
                                  className={`h-4 w-4 ${
                                    star <= testi.rating ? "text-[#0F766E]" : "text-[#CBD5E1]"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-semibold text-[#0B1220]">
                              {testi.rating} dari 5
                            </span>
                          </div>
                          <p className="mt-4 border-l-2 border-[#0D9488] pl-4 text-sm leading-relaxed text-[#0B1220]">
                            &ldquo;{testi.review}&rdquo;
                          </p>
                        </div>
                        <footer className="mt-5 border-t border-[#E2E8F0] pt-4">
                          <div className="font-heading text-sm font-bold text-[#0B1220]">
                            {testi.customerName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5B6576]">
                            <IconDeviceMobile className="h-3.5 w-3.5" />
                            <span>{testi.deviceType}</span>
                          </div>
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Bottom Dark Navy CTA */}
        <section className="band-navy py-16 lg:py-20">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center lg:px-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                Konsultasi Cepat
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white sm:text-3xl">
                Device Anda Mengalami Masalah Serupa?
              </h2>
              <p className="mt-2 text-sm text-white/75">
                Konsultasikan langsung ke WhatsApp admin TechFixSoftware. Biaya mulai Rp50.000.
              </p>
            </div>
            <Link href="/kontak" className="btn-pill-inverse shrink-0">
              <span>Konsultasi Sekarang</span>
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
