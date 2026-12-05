import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { IconChevronRight } from "@tabler/icons-react";

export interface PageHeroBreadcrumb {
  label: string;
  href?: string;
}

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: PageHeroBreadcrumb[];
  imageSrc?: string;
  imageAlt?: string;
  variant?: "dark" | "light";
  children?: React.ReactNode;
}

export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  imageSrc = "/images/redesign/hero-android-lab.jpg",
  imageAlt = "Meja kerja spesialis software Android TechFixSoftware",
  variant = "dark",
  children,
}: PageHeroProps) {
  if (variant === "light") {
    return (
      <section className="border-b border-[#E2E8F0] bg-[#F4F7F6] pt-28 pb-12 lg:pt-32 lg:pb-16">
        <div className="mx-auto max-w-[1200px] px-4 lg:px-8">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[#5B6576]">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <IconChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-[#0F766E]">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-[#0B1220]">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}
          {eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0F766E]">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-2 max-w-3xl font-heading text-3xl font-bold tracking-[-0.02em] text-[#0B1220] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            {title}
          </h1>
          {description && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#5B6576]">
              {description}
            </p>
          )}
          {children && <div className="mt-6">{children}</div>}
        </div>
      </section>
    );
  }

  return (
    <section className="page-hero-dark band-rounded-b relative pt-28 pb-14 lg:pt-36 lg:pb-20">
      <div className="absolute inset-0 z-0" aria-hidden="true">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="animate-hero-breath object-cover object-center opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(120deg, rgba(11,18,32,0.95) 0%, rgba(11,18,32,0.84) 55%, rgba(15,118,110,0.42) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 lg:px-8">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-white/70">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                {idx > 0 && <IconChevronRight className="h-3.5 w-3.5 text-white/40" aria-hidden="true" />}
                {crumb.href ? (
                  <Link href={crumb.href} className="transition-colors hover:text-[#2DD4BF]">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-medium text-white">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        {eyebrow && (
          <p className="animate-hero-1 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#2DD4BF] backdrop-blur-sm">
            {eyebrow}
          </p>
        )}

        <h1 className="animate-hero-2 mt-4 max-w-3xl font-heading text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl lg:text-[3rem] lg:leading-[1.1]">
          {title}
        </h1>

        {description && (
          <p className="animate-hero-3 mt-4 max-w-2xl text-base leading-relaxed text-white/80 lg:text-[17px]">
            {description}
          </p>
        )}

        {children && <div className="animate-hero-4 mt-7">{children}</div>}
      </div>
    </section>
  );
}
