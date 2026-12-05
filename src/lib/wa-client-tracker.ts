"use client";

const VISITOR_STORAGE_KEY = "tfs_vid";
const UTM_STORAGE_KEY = "tfs_utm_v1";
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

interface StoredUtm {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const arr = new Uint8Array(8);
    window.crypto.getRandomValues(arr);
    const created = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return "";
  }
}

export function readCapturedUtm(): StoredUtm {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl: StoredUtm = {
      utmSource: params.get("utm_source")?.trim() || undefined,
      utmMedium: params.get("utm_medium")?.trim() || undefined,
      utmCampaign: params.get("utm_campaign")?.trim() || undefined,
    };

    if (fromUrl.utmSource || fromUrl.utmMedium || fromUrl.utmCampaign) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fromUrl));
      return fromUrl;
    }

    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredUtm;
  } catch {
    return {};
  }
}

export function generateClientWaRefCode(): string {
  let suffix = "";
  try {
    const arr = new Uint8Array(4);
    window.crypto.getRandomValues(arr);
    for (let i = 0; i < 4; i += 1) {
      suffix += REF_CHARS[arr[i] % REF_CHARS.length];
    }
  } catch {
    for (let i = 0; i < 4; i += 1) {
      suffix += REF_CHARS[Math.floor(Math.random() * REF_CHARS.length)];
    }
  }
  return `WA-${suffix}`;
}

export function appendRefCodeToWaUrl(rawHref: string, refCode: string): string {
  try {
    const parsed = new URL(rawHref);
    if (!parsed.hostname.includes("wa.me") && !parsed.hostname.includes("whatsapp.com")) {
      return rawHref;
    }
    const existingText = parsed.searchParams.get("text") || "";
    if (/\[Ref:\s*WA-[A-Z0-9]{4,6}\]/i.test(existingText)) {
      return rawHref;
    }
    const nextText = existingText.trim()
      ? `${existingText.trim()}\n\n[Ref: ${refCode}]`
      : `Halo TechFixSoftware, saya ingin konsultasi servis Android. [Ref: ${refCode}]`;
    parsed.searchParams.set("text", nextText);
    return parsed.toString();
  } catch {
    return rawHref;
  }
}

export interface AutoWaCaptureParams {
  source: "DIAGNOSA_WA" | "BOT_WA" | "WA_CLICK";
  deviceType?: string | null;
  serviceSlug?: string | null;
  serviceMode?: "REMOTE" | "OFFLINE" | null;
  complaint?: string | null;
  pagePath?: string | null;
}

/**
 * Mengirim beacon non-blocking ke `/api/v1/leads/wa-click` dan mengembalikan refCode unik
 * yang langsung disisipkan ke prateks WhatsApp tanpa menunda pembukaan tab WA.
 */
export function triggerAutoWaCapture(params: AutoWaCaptureParams): string {
  const refCode = generateClientWaRefCode();
  if (typeof window === "undefined") return refCode;

  const utm = readCapturedUtm();
  const payload = JSON.stringify({
    refCode,
    visitorId: getOrCreateVisitorId() || null,
    source: params.source,
    pagePath: params.pagePath || window.location.pathname,
    deviceType: params.deviceType || null,
    serviceSlug: params.serviceSlug || null,
    serviceMode: params.serviceMode || null,
    complaint: params.complaint || null,
    utmSource: utm.utmSource || null,
    utmMedium: utm.utmMedium || null,
    utmCampaign: utm.utmCampaign || null,
  });

  try {
    const blob = new Blob([payload], { type: "application/json" });
    const sent = typeof navigator.sendBeacon === "function"
      ? navigator.sendBeacon("/api/v1/leads/wa-click", blob)
      : false;
    if (!sent) {
      void fetch("/api/v1/leads/wa-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Jangan pernah gagalkan navigasi ke WhatsApp
  }

  return refCode;
}
