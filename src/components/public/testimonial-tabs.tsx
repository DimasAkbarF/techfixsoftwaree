"use client";

import * as React from "react";
import Link from "next/link";
import { IconArrowRight, IconStarFilled } from "@tabler/icons-react";

export interface TestimonialTabItem {
  id: string;
  customerName: string;
  serviceName: string | null;
  content: string;
  rating: number | null;
  imageUrl: string | null;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function TestimonialTabs({
  testimonials,
}: {
  testimonials: TestimonialTabItem[];
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  if (testimonials.length === 0) return null;

  const active = testimonials[activeIndex] ?? testimonials[0];

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Left: Vertical Selector Cards (computer-repair-128 signature) */}
      <div
        role="tablist"
        aria-label="Pilih testimoni pelanggan"
        className="flex flex-col gap-3.5 lg:col-span-5"
      >
        {testimonials.map((item, index) => {
          const isSelected = index === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`testimonial-panel-${item.id}`}
              id={`testimonial-tab-${item.id}`}
              onClick={() => setActiveIndex(index)}
              className={[
                "flex w-full cursor-pointer items-center gap-4 rounded-2xl px-5 py-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]",
                isSelected
                  ? "bg-[#0F766E] text-white shadow-lg"
                  : "border border-white/20 bg-white/[0.03] text-white/80 hover:border-white/40 hover:bg-white/[0.07]",
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className={[
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-[#0F766E]/30 text-[#2DD4BF]",
                ].join(" ")}
              >
                {getInitials(item.customerName)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-semibold text-white">
                  {item.customerName}
                </p>
                <p
                  className={[
                    "truncate text-xs",
                    isSelected ? "text-white/85" : "text-white/60",
                  ].join(" ")}
                >
                  {item.serviceName || "Pelanggan Servis Remote"}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right: Active Quote Panel */}
      <div
        key={active.id}
        role="tabpanel"
        id={`testimonial-panel-${active.id}`}
        aria-labelledby={`testimonial-tab-${active.id}`}
        className="animate-tab-in lg:col-span-7 lg:pl-4"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
          Testimoni Pelanggan
        </p>
        <h2 className="mt-2 font-heading text-2xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl">
          Apa Kata Mereka Setelah Device Pulih
        </h2>

        {active.rating && (
          <div className="mt-5 flex items-center gap-1 text-[#2DD4BF]" aria-label={`Rating ${active.rating} dari 5`}>
            {Array.from({ length: Math.min(5, Math.max(1, active.rating)) }).map((_, i) => (
              <IconStarFilled key={i} className="h-4 w-4" />
            ))}
          </div>
        )}

        <blockquote className="mt-5 border-l-2 border-[#0D9488] pl-5 text-base leading-relaxed text-white/90 sm:text-lg">
          &ldquo;{active.content}&rdquo;
        </blockquote>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
          <div>
            <p className="font-heading text-sm font-semibold text-white">
              {active.customerName}
            </p>
            <p className="text-xs text-white/65">
              {active.serviceName || "Layanan Software Android"}
            </p>
          </div>
          <Link
            href="/testimonials"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2DD4BF] transition-colors hover:text-white"
          >
            <span>Lihat semua dokumentasi</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
