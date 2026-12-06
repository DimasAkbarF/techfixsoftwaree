"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  IconArrowRight,
  IconChevronDown,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import { BrandLogo } from "@/components/brand-logo";

const NAV = [
  { href: "/services", label: "Layanan", key: "katalog" },
  { href: "/cara-kerja", label: "Cara Kerja", key: "cara-kerja" },
  { href: "/diagnosa", label: "Diagnosa", key: "diagnosa" },
  { href: "/articles", label: "Artikel", key: "artikel" },
  { href: "/testimonials", label: "Testimoni", key: "testimoni" },
  { href: "/tentang", label: "Tentang", key: "tentang" },
] as const;

export type PublicNavKey =
  | (typeof NAV)[number]["key"]
  | "beranda"
  | "cek-servis"
  | "kontak";

type NavService = { name: string; slug: string };

export function PublicHeaderNav({
  active,
  overlay,
  services,
}: {
  active?: PublicNavKey;
  /** Menyatu dengan hero gelap saat halaman berada di paling atas. */
  overlay: boolean;
  services: NavService[];
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const next = window.scrollY > 24;
      setScrolled((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setMobileServicesOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) {
        setOpen(false);
        setMobileServicesOpen(false);
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const lightInk = overlay && !scrolled && !open;

  return (
    <>
      <header
        className={[
          "fixed inset-x-0 top-0 z-40 transition-all duration-200",
          lightInk
            ? "bg-transparent"
            : "border-b border-[#E2E8F0]/90 bg-white/95 shadow-xs backdrop-blur-md",
        ].join(" ")}
      >
        <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between gap-3 px-4 lg:h-[88px] lg:px-6 xl:gap-4 xl:px-8">
          <Link
            href="/"
            aria-label="TechFixSoftware Beranda"
            className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            <BrandLogo className="h-9 sm:h-10" light={lightInk} priority />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => {
              const isActive = active === item.key;

              if (item.key === "katalog" && services.length > 0) {
                return (
                  <div
                    key={item.key}
                    className="relative"
                    onMouseEnter={() => setServicesOpen(true)}
                    onMouseLeave={() => setServicesOpen(false)}
                  >
                    <Link
                      href={item.href}
                      prefetch={true}
                      aria-expanded={servicesOpen}
                      className={[
                        "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-sm font-medium transition-colors xl:px-3.5 xl:text-[15px]",
                        lightInk
                          ? isActive
                            ? "font-semibold text-[#2DD4BF]"
                            : "text-white/90 hover:text-[#2DD4BF]"
                          : isActive
                            ? "font-semibold text-[#0F766E]"
                            : "text-[#0B1220]/80 hover:text-[#0F766E]",
                      ].join(" ")}
                    >
                      <span>{item.label}</span>
                      <IconChevronDown
                        className={[
                          "h-4 w-4 transition-transform duration-150",
                          servicesOpen ? "rotate-180" : "",
                        ].join(" ")}
                      />
                    </Link>

                    <div
                      inert={!servicesOpen || undefined}
                      className={[
                        "absolute left-0 top-full pt-2 transition-opacity duration-150",
                        servicesOpen
                          ? "animate-dropdown-in pointer-events-auto visible opacity-100"
                          : "pointer-events-none invisible opacity-0",
                      ].join(" ")}
                    >
                      <div className="w-72 rounded-2xl border border-[#E2E8F0] bg-white p-2 shadow-xl">
                        {services.map((srv) => (
                          <Link
                            key={srv.slug}
                            href={`/services/${srv.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0B1220] transition-colors hover:bg-[#F4F7F6] hover:text-[#0F766E]"
                          >
                            <span className="truncate">{srv.name}</span>
                            <IconArrowRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                          </Link>
                        ))}
                        <div className="mt-1 border-t border-[#E2E8F0] pt-1">
                          <Link
                            href="/services"
                            onClick={() => setServicesOpen(false)}
                            className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDFA]"
                          >
                            <span>Lihat semua layanan</span>
                            <IconArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  prefetch={true}
                  className={[
                    "inline-flex h-10 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-medium transition-colors xl:px-3.5 xl:text-[15px]",
                    lightInk
                      ? isActive
                        ? "font-semibold text-[#2DD4BF]"
                        : "text-white/90 hover:text-[#2DD4BF]"
                      : isActive
                        ? "font-semibold text-[#0F766E]"
                        : "text-[#0B1220]/80 hover:text-[#0F766E]",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-3">
            <Link
              href="/cek-servis"
              prefetch={true}
              className={[
                "inline-flex h-10 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-semibold transition-colors xl:px-3.5",
                lightInk
                  ? active === "cek-servis"
                    ? "text-[#2DD4BF]"
                    : "text-white/90 hover:text-[#2DD4BF]"
                  : active === "cek-servis"
                    ? "text-[#0F766E]"
                    : "text-[#0B1220] hover:text-[#0F766E]",
              ].join(" ")}
            >
              Cek Servis
            </Link>
            <Link
              href="/kontak"
              prefetch={true}
              className="btn-pill-primary shrink-0 whitespace-nowrap !min-h-[44px] !px-5 !text-sm"
            >
              <span>Konsultasi WA</span>
              <IconArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            ref={toggleRef}
            type="button"
            aria-label="Buka menu navigasi"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={[
              "inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors lg:hidden",
              lightInk
                ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                : "border border-[#E2E8F0] bg-[#F4F7F6] text-[#0B1220] hover:bg-[#E2E8F0]",
            ].join(" ")}
          >
            <IconMenu2 className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Fullscreen Drawer (selalu ter-render di SSR DOM agar Googlebot Smartphone membaca navigasi utama) */}
      <div
        role={open ? "dialog" : undefined}
        aria-modal={open ? "true" : undefined}
        inert={!open || undefined}
        aria-label="Menu navigasi"
        className={[
          "mobile-nav-overlay fixed inset-0 z-50 flex-col overflow-y-auto px-5 pb-10 pt-5 lg:hidden",
          open ? "flex" : "hidden",
        ].join(" ")}
      >
          <div className="flex items-center justify-between">
            <Link href="/" onClick={() => setOpen(false)}>
              <BrandLogo className="h-9" light />
            </Link>
            <button
              ref={closeBtnRef}
              type="button"
              aria-label="Tutup menu navigasi"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white"
            >
              <IconX className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Navigasi mobile" className="mt-8 flex-1 space-y-1">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className={[
                "flex items-center justify-between rounded-xl px-4 py-3.5 font-heading text-xl font-bold",
                active === "beranda" ? "bg-white/10 text-[#2DD4BF]" : "text-white",
              ].join(" ")}
            >
              <span>Beranda</span>
              <IconArrowRight className="h-4 w-4 opacity-60" />
            </Link>

            {NAV.map((item) => {
              const isActive = active === item.key;
              if (item.key === "katalog" && services.length > 0) {
                return (
                  <div key={item.key}>
                    <div
                      className={[
                        "flex w-full items-center justify-between rounded-xl",
                        isActive ? "bg-white/10 text-[#2DD4BF]" : "text-white",
                      ].join(" ")}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="flex-1 px-4 py-3.5 font-heading text-xl font-bold"
                      >
                        {item.label}
                      </Link>
                      <button
                        type="button"
                        aria-label="Tampilkan daftar layanan"
                        onClick={() => setMobileServicesOpen((v) => !v)}
                        aria-expanded={mobileServicesOpen}
                        className="inline-flex h-12 w-12 items-center justify-center rounded-xl"
                      >
                        <IconChevronDown
                          className={[
                            "h-5 w-5 transition-transform",
                            mobileServicesOpen ? "rotate-180 text-[#2DD4BF]" : "opacity-70",
                          ].join(" ")}
                        />
                      </button>
                    </div>
                    <div
                      className={[
                        "ml-4 mt-1 space-y-1 border-l border-white/15 pl-4",
                        mobileServicesOpen ? "block" : "hidden",
                      ].join(" ")}
                    >
                      {services.map((srv) => (
                        <Link
                          key={srv.slug}
                          href={`/services/${srv.slug}`}
                          onClick={() => setOpen(false)}
                          className="block py-2 text-sm text-white/80 hover:text-white"
                        >
                          {srv.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={[
                    "flex items-center justify-between rounded-xl px-4 py-3.5 font-heading text-xl font-bold",
                    isActive ? "bg-white/10 text-[#2DD4BF]" : "text-white",
                  ].join(" ")}
                >
                  <span>{item.label}</span>
                  <IconArrowRight className="h-4 w-4 opacity-60" />
                </Link>
              );
            })}

            <Link
              href="/cek-servis"
              onClick={() => setOpen(false)}
              className={[
                "flex items-center justify-between rounded-xl px-4 py-3.5 font-heading text-xl font-bold",
                active === "cek-servis" ? "bg-white/10 text-[#2DD4BF]" : "text-white",
              ].join(" ")}
            >
              <span>Cek Status Servis</span>
              <IconArrowRight className="h-4 w-4 opacity-60" />
            </Link>

            <Link
              href="/kontak"
              onClick={() => setOpen(false)}
              className={[
                "flex items-center justify-between rounded-xl px-4 py-3.5 font-heading text-xl font-bold",
                active === "kontak" ? "bg-white/10 text-[#2DD4BF]" : "text-white",
              ].join(" ")}
            >
              <span>Kontak Kami</span>
              <IconArrowRight className="h-4 w-4 opacity-60" />
            </Link>
          </nav>

          <div className="mt-8 border-t border-white/15 pt-6">
            <Link
              href="/kontak"
              onClick={() => setOpen(false)}
              className="btn-pill-inverse w-full"
            >
              <span>Konsultasi via WhatsApp</span>
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
      </div>
    </>
  );
}
