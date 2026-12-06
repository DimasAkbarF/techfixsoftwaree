"use client";

import * as React from "react";
import Link from "next/link";
import { IconArrowRight, IconX } from "@tabler/icons-react";
import { BrandLogo } from "@/components/brand-logo";

export interface PromoPopupProps {
  enabled: boolean;
  badge?: string | null;
  title?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  footnote?: string | null;
}

const PROMO_SESSION_KEY = "tf_promo_seen_v1";

function hasSeenPromoInSession(): boolean {
  try {
    return window.sessionStorage.getItem(PROMO_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markPromoSeenInSession(): void {
  try {
    window.sessionStorage.setItem(PROMO_SESSION_KEY, "1");
  } catch {
    // Abaikan bila mode privat browser memblokir sessionStorage.
  }
}

export function PromoPopup({
  enabled,
  badge,
  title,
  description,
  imageUrl,
  ctaLabel,
  ctaHref,
  footnote,
}: PromoPopupProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = React.useRef(false);

  const dismiss = React.useCallback(() => {
    markPromoSeenInSession();
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
      dialog.close();
    }
  }, []);

  React.useEffect(() => {
    if (!enabled || !title?.trim() || hasSeenPromoInSession()) return;

    let opened = false;
    const openOnce = () => {
      if (opened || hasSeenPromoInSession()) return;
      const dialog = dialogRef.current;
      if (dialog && !dialog.open) {
        opened = true;
        markPromoSeenInSession();
        dialog.showModal();
      }
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };

    const onScroll = () => {
      if (window.scrollY > 180) {
        openOnce();
      }
    };

    const timer = window.setTimeout(openOnce, 5500);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [enabled, title]);

  if (!enabled || !title?.trim()) return null;

  const photo = imageUrl?.trim() || "/images/redesign/hero-android-lab.jpg";
  const resolvedHref = ctaHref?.trim() || "/#konsultasi";
  const isExternal = resolvedHref.startsWith("https://");

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="promo-popup-title"
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={markPromoSeenInSession}
      onPointerDown={(e) => {
        if ("closedBy" in HTMLDialogElement.prototype) return;
        pressedOutsideRef.current = isOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if ("closedBy" in HTMLDialogElement.prototype) return;
        if (pressedOutsideRef.current && isOutsideDialog(e)) dismiss();
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[780px] overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-0 text-[#0B1220] shadow-[0_32px_90px_rgba(11,18,32,0.38)]"
    >
      <div className="animate-tab-in relative grid grid-cols-1 md:grid-cols-12">
        {/* Close button */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup pemberitahuan"
          className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#0B1220] shadow-sm backdrop-blur transition-colors hover:bg-[#F4F7F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          <IconX className="h-5 w-5" />
        </button>

        {/* Left: Branded Visual Panel */}
        <div className="relative min-h-[210px] overflow-hidden bg-[#0B1220] md:col-span-5 md:min-h-[400px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt={title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(11,18,32,0.52) 0%, rgba(11,18,32,0.12) 45%, rgba(11,18,32,0.72) 100%)",
            }}
          />
          <div className="absolute left-5 top-5 z-10 rounded-full border border-white/15 bg-[#0B1220]/65 px-3 py-1.5 backdrop-blur-sm">
            <BrandLogo className="h-5" light />
          </div>
          <div className="absolute bottom-4 left-5 right-5 z-10 hidden md:block">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2DD4BF]">
              Cepat, Aman &amp; Murah
            </p>
          </div>
        </div>

        {/* Right: Clean Content Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-9 md:col-span-7 md:pr-10">
          {badge && (
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F766E]/25 bg-[#F0FDFA] px-3.5 py-1 text-xs font-semibold text-[#0F766E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
                {badge}
              </span>
            </div>
          )}

          <p
            id="promo-popup-title"
            className="mt-4 font-heading text-2xl font-bold leading-tight tracking-[-0.02em] text-[#0B1220] sm:text-[1.75rem]"
          >
            {title}
          </p>

          {description && (
            <p className="mt-3.5 whitespace-pre-line text-sm leading-relaxed text-[#5B6576]">
              {description}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {ctaLabel &&
              (isExternal ? (
                <a
                  href={resolvedHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={dismiss}
                  className="btn-pill-primary"
                >
                  <span>{ctaLabel}</span>
                  <IconArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link href={resolvedHref} onClick={dismiss} className="btn-pill-primary">
                  <span>{ctaLabel}</span>
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              ))}

            <button
              type="button"
              onClick={dismiss}
              className="cursor-pointer rounded-full px-4 py-2.5 text-xs font-semibold text-[#5B6576] transition-colors hover:bg-[#F4F7F6] hover:text-[#0B1220]"
            >
              Nanti saja
            </button>
          </div>

          {footnote && (
            <p className="mt-5 border-t border-[#E2E8F0] pt-4 text-[11px] leading-relaxed text-[#5B6576]">
              {footnote}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
