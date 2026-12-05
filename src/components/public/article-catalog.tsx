"use client";

import * as React from "react";
import Link from "next/link";
import { IconArrowRight, IconArticle, IconSearch, IconX } from "@tabler/icons-react";

export type ArticleTopic =
  | "Root & UBL"
  | "Bootloop & Unbrick"
  | "Custom ROM & Recovery"
  | "Firmware & Partisi";

export interface ArticleCatalogItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverImageUrl: string | null;
  publishedLabel: string;
  topic: ArticleTopic;
}

const TOPICS: Array<"ALL" | ArticleTopic> = [
  "ALL",
  "Root & UBL",
  "Bootloop & Unbrick",
  "Custom ROM & Recovery",
  "Firmware & Partisi",
];

export function ArticleCatalog({ articles }: { articles: ArticleCatalogItem[] }) {
  const [query, setQuery] = React.useState("");
  const [selectedTopic, setSelectedTopic] = React.useState<"ALL" | ArticleTopic>("ALL");

  const topicCounts = React.useMemo(() => {
    const counts = new Map<string, number>();
    counts.set("ALL", articles.length);
    for (const item of articles) {
      counts.set(item.topic, (counts.get(item.topic) ?? 0) + 1);
    }
    return counts;
  }, [articles]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((item) => {
      const matchTopic = selectedTopic === "ALL" || item.topic === selectedTopic;
      const matchQuery =
        q.length === 0 ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q);
      return matchTopic && matchQuery;
    });
  }, [articles, query, selectedTopic]);

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {TOPICS.map((topic) => {
            const count = topicCounts.get(topic) ?? 0;
            if (topic !== "ALL" && count === 0) return null;
            const active = selectedTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={[
                  "cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all",
                  active
                    ? "bg-[#0F766E] text-white shadow-xs"
                    : "border border-[#CBD5E1] bg-white text-[#0B1220] hover:border-[#0F766E] hover:text-[#0F766E]",
                ].join(" ")}
              >
                {topic === "ALL" ? `Semua (${count})` : `${topic} (${count})`}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6576]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari panduan (bootloop, magisk...)"
            aria-label="Cari artikel"
            className="h-10 w-full rounded-full border border-[#CBD5E1] bg-white pl-10 pr-9 text-xs text-[#0B1220] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#5B6576] hover:text-[#0B1220]"
            >
              <IconX className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-[#F4F7F6] p-12 text-center">
          <IconArticle className="mx-auto mb-3 h-10 w-10 text-[#5B6576]" />
          <h2 className="font-heading text-base font-bold text-[#0B1220]">
            Artikel tidak ditemukan
          </h2>
          <p className="mt-1 text-xs text-[#5B6576]">
            Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#0F766E]/35 hover:shadow-lg"
            >
              <Link href={`/articles/${article.slug}`} prefetch={true} className="flex flex-1 flex-col">
                {article.coverImageUrl && (
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#F4F7F6]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={article.coverImageUrl}
                      alt={article.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-full border border-[#0F766E]/35 bg-[#F0FDFA] px-3 py-0.5 font-semibold text-[#0F766E]">
                      {article.topic}
                    </span>
                    <span className="text-[#5B6576]">{article.publishedLabel}</span>
                  </div>

                  <h2 className="mt-4 font-heading text-lg font-bold leading-snug text-[#0B1220] transition-colors group-hover:text-[#0F766E]">
                    {article.title}
                  </h2>

                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#5B6576]">
                    {article.summary}
                  </p>

                  <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-[#0F766E]">
                    <span>Baca Selengkapnya</span>
                    <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
