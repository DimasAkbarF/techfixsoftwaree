"use client";

import * as React from "react";
import Link from "next/link";
import { IconArrowRight, IconFilter, IconTool } from "@tabler/icons-react";

interface CatalogService {
  id: string;
  name: string;
  slug: string;
  category: string;
  summary: string;
  priceFromLabel: string;
  icon: string | null;
}

export function ServiceList({ services }: { services: CatalogService[] }) {
  if (services.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-[#F4F7F6] p-12 text-center">
        <IconTool className="mx-auto mb-3 h-10 w-10 text-[#5B6576]" />
        <h2 className="mb-1 font-heading text-lg font-bold text-[#0B1220]">
          Tidak ada layanan pada kategori ini
        </h2>
        <p className="mx-auto mb-5 max-w-sm text-sm text-[#5B6576]">
          Silakan reset filter untuk melihat seluruh katalog servis software Android yang tersedia.
        </p>
        <Link href="/services" className="btn-pill-outline-teal">
          Reset Filter
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {services.map((service, idx) => (
        <Link
          key={service.id}
          href={`/services/${service.slug}`}
          prefetch={true}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#0F766E]/40 hover:shadow-lg"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[#5B6576]">
                &mdash; {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="rounded-full border border-[#0F766E]/35 bg-[#F0FDFA] px-3 py-0.5 text-xs font-semibold text-[#0F766E]">
                {service.category}
              </span>
            </div>

            <h2 className="mt-4 font-heading text-xl font-bold leading-snug text-[#0B1220] transition-colors group-hover:text-[#0F766E]">
              {service.name}
            </h2>
            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#5B6576]">
              {service.summary}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
            <div>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-[#5B6576]">
                Biaya Awal
              </span>
              <span className="font-mono text-sm font-semibold text-[#0B1220]">
                {service.priceFromLabel}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
              <span>Detail</span>
              <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function ServiceCatalog({ services }: { services: CatalogService[] }) {
  const [category, setCategory] = React.useState("");

  React.useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("category") || "";
    if (param) setCategory(param.trim());
  }, []);

  const categories = Array.from(new Set(services.map((service) => service.category)));
  const filtered = category ? services.filter((s) => s.category === category) : services;

  const select = (cat: string) => {
    setCategory(cat);
    window.history.replaceState(
      null,
      "",
      cat ? `/services?category=${encodeURIComponent(cat)}` : "/services"
    );
  };

  const chipClass = (active: boolean) =>
    [
      "shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all",
      active
        ? "bg-[#0F766E] text-white shadow-xs"
        : "border border-[#CBD5E1] bg-white text-[#0B1220] hover:border-[#0F766E] hover:text-[#0F766E]",
    ].join(" ");

  return (
    <>
      <div className="mb-8 flex items-center gap-2.5 overflow-x-auto pb-2">
        <div className="mr-1 flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6576]">
          <IconFilter className="h-4 w-4 text-[#0F766E]" />
          <span>Kategori:</span>
        </div>
        <button
          type="button"
          aria-pressed={!category}
          onClick={() => select("")}
          className={chipClass(!category)}
        >
          Semua Layanan
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => select(cat)}
            className={chipClass(category === cat)}
          >
            {cat}
          </button>
        ))}
      </div>
      <ServiceList services={filtered} />
    </>
  );
}
