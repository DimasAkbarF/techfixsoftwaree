import * as React from "react";
import Link from "next/link";
import { getPublishedArticles } from "@/lib/public-data";
import { PublicHeader } from "@/components/public/public-header";
import { PublicFooter } from "@/components/public/public-footer";
import { PageHero } from "@/components/public/page-hero";
import {
  ArticleCatalog,
  type ArticleCatalogItem,
  type ArticleTopic,
} from "@/components/public/article-catalog";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumb, pageSeo } from "@/lib/seo";
import { IconArticle } from "@tabler/icons-react";
import type { Metadata } from "next";

export const revalidate = 300;

export const metadata: Metadata = pageSeo({
  title: "Artikel & Panduan Servis Android — TechFixSoftware",
  description:
    "Panduan teknis seputar bootloop, brick, flashing firmware, root, dan perawatan software perangkat Android.",
  path: "/articles",
});

function tanggal(date: Date | string | null) {
  if (!date) return "Baru saja";
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function ringkasan(content: string) {
  const flat = content.replace(/\s+/g, " ").trim();
  return flat.length > 140 ? flat.slice(0, 140).replace(/\s+\S*$/, "") : flat;
}

function classifyTopic(title: string, slug: string): ArticleTopic {
  const text = `${title} ${slug}`.toLowerCase();
  if (/(root|magisk|kernelsu|ubl|bootloader|play integrity|safetynet)/.test(text)) {
    return "Root & UBL";
  }
  if (/(bootloop|brick|unbrick|edl|9008|mati total|fastboot|stuck)/.test(text)) {
    return "Bootloop & Unbrick";
  }
  if (/(custom rom|twrp|orangefox|recovery|lineage|pixelos|crdroid|evolution)/.test(text)) {
    return "Custom ROM & Recovery";
  }
  return "Firmware & Partisi";
}

export default async function ArticlesPublicPage() {
  const articles = await getPublishedArticles();
  const catalogItems: ArticleCatalogItem[] = articles.map((article) => ({
    id: article.id,
    slug: article.slug,
    title: article.title,
    summary: ringkasan(article.content),
    coverImageUrl: article.coverImageUrl,
    publishedLabel: tanggal(article.publishedAt),
    topic: classifyTopic(article.title, article.slug),
  }));

  return (
    <div className="page-canvas min-h-screen bg-white">
      <PublicHeader active="artikel" overlay />

      <PageHero
        eyebrow="Edukasi & Panduan Teknis"
        title="Artikel & Panduan Servis Android"
        description="Catatan teknis langsung dari pengalaman lapangan seputar penyebab bootloop, penanganan EDL 9008, root Magisk/KernelSU, dan perawatan software Android."
        breadcrumbs={[
          { label: "Beranda", href: "/" },
          { label: "Artikel" },
        ]}
      />

      <main id="main" className="mx-auto max-w-[1200px] px-4 py-14 lg:px-8 lg:py-20">
        <JsonLd
          data={breadcrumb([
            { name: "Beranda", path: "/" },
            { name: "Artikel", path: "/articles" },
          ])}
        />

        {articles.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-[#F4F7F6] p-12 text-center">
            <IconArticle className="mx-auto mb-3 h-10 w-10 text-[#5B6576]" />
            <h2 className="mb-1 font-heading text-lg font-bold text-[#0B1220]">
              Belum ada artikel yang dipublikasikan
            </h2>
            <p className="mx-auto mb-5 max-w-sm text-sm text-[#5B6576]">
              Kembali lagi nanti untuk panduan dan artikel terbaru dari tim TechFixSoftware.
            </p>
            <Link href="/services" className="btn-pill-outline-teal">
              Lihat Katalog Layanan
            </Link>
          </div>
        ) : (
          <ArticleCatalog articles={catalogItems} />
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
