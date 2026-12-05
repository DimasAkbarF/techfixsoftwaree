"use client";

import * as React from "react";
import { trackEvent } from "@/components/seo/google-analytics";
import {
  appendRefCodeToWaUrl,
  triggerAutoWaCapture,
} from "@/lib/wa-client-tracker";

interface TrackedWaLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  source: string;
  label?: string;
  captureSource?: "DIAGNOSA_WA" | "BOT_WA" | "WA_CLICK";
  deviceType?: string;
  serviceSlug?: string;
  serviceMode?: "REMOTE" | "OFFLINE";
  complaintHint?: string;
}

/**
 * Link eksternal ke WhatsApp (wa.me) yang otomatis:
 * 1) Mengirim event konversi ke GA4,
 * 2) Mengirim beacon non-blocking ke `/api/v1/leads/wa-click` agar klik tercatat otomatis di admin,
 * 3) Menyisipkan `[Ref: WA-XXXX]` ke prateks WA untuk auto-merge dengan webhook inbound WA.
 */
export function TrackedWaLink({
  source,
  label,
  captureSource = "WA_CLICK",
  deviceType,
  serviceSlug,
  serviceMode,
  complaintHint,
  href,
  onClick,
  ...props
}: TrackedWaLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        trackEvent("whatsapp_direct_click", { source, label });
        const refCode = triggerAutoWaCapture({
          source: captureSource,
          deviceType: deviceType || null,
          serviceSlug: serviceSlug || null,
          serviceMode: serviceMode || null,
          complaint:
            complaintHint ||
            (label ? `Klik WA (${source}: ${label})` : `Klik WA dari ${source}`),
        });
        if (href) {
          e.currentTarget.href = appendRefCodeToWaUrl(href, refCode);
        }
        onClick?.(e);
      }}
      {...props}
    />
  );
}
