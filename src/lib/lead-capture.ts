import crypto from "crypto";
import { revalidateTag } from "next/cache";
import { LeadActivityKind, LeadSource, LeadStatus, ServiceMode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";
import { normalizePhone } from "@/lib/phone";
import { notifyNewLead } from "@/lib/notify-lead";

const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const WA_REF_REGEX = /\[Ref:\s*(WA-[A-Z0-9]{4,6})\]/i;
const BOT_UA_REGEX =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|headless|lighthouse|curl|wget|python-requests|axios|postman/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return BOT_UA_REGEX.test(userAgent);
}

export function generateWaRefCode(length = 4): string {
  const bytes = crypto.randomBytes(length);
  let suffix = "";
  for (let i = 0; i < length; i += 1) {
    suffix += REF_CHARS[bytes[i] % REF_CHARS.length];
  }
  return `WA-${suffix}`;
}

export function extractWaRefCode(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(WA_REF_REGEX);
  return match?.[1] ? match[1].toUpperCase() : null;
}

export function sanitizeLandingPage(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  return trimmed.slice(0, 180);
}

function invalidateLeadCaches() {
  try {
    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);
  } catch {
    // Abaikan bila dipanggil di luar request context Next.js
  }
}

export interface SyncChatToLeadInput {
  chatSessionId: string;
  shortCode: string;
  customerName: string;
  customerPhone: string | null;
  messageText: string;
  pagePath?: string | null;
  botContext?: string | null;
  isNewMessage?: boolean;
}

/**
 * Otomatis mencatat atau menautkan sesi Live Chat CS ke tabel Lead secara permanen,
 * sehingga prospek tidak hilang walau sesi chat sementara dihapus saat idle > 5 menit.
 */
export async function syncChatSessionToLead(input: SyncChatToLeadInput): Promise<string | null> {
  const cleanPhone = input.customerPhone ? normalizePhone(input.customerPhone) : null;
  const cleanPath = sanitizeLandingPage(input.pagePath);
  const clippedMsg = input.messageText.trim().slice(0, 800);

  try {
    // 1. Sudah tertaut ke Lead sebelumnya?
    const linked = await prisma.lead.findUnique({
      where: { chatSessionId: input.chatSessionId },
      select: { id: true, complaint: true },
    });

    if (linked) {
      if (input.isNewMessage && clippedMsg) {
        await prisma.leadActivity.create({
          data: {
            leadId: linked.id,
            kind: LeadActivityKind.AUTO_CAPTURE,
            message: `Live Chat [#${input.shortCode}]: ${clippedMsg}`,
          },
        });
        invalidateLeadCaches();
      }
      return linked.id;
    }

    // 2. Cek apakah nomor WA yang sama sudah punya Lead aktif dalam 24 jam terakhir
    if (cleanPhone && cleanPhone.length >= 9) {
      const recentActive = await prisma.lead.findFirst({
        where: {
          phone: cleanPhone,
          status: {
            in: [
              LeadStatus.INQUIRY,
              LeadStatus.NEW,
              LeadStatus.CONTACTED,
              LeadStatus.ANALYSING,
              LeadStatus.NEGOTIATING,
              LeadStatus.SCHEDULED,
            ],
          },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          chatSessionId: null,
        },
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true },
      });

      if (recentActive) {
        await prisma.$transaction([
          prisma.lead.update({
            where: { id: recentActive.id },
            data: {
              chatSessionId: input.chatSessionId,
              ...(recentActive.status === LeadStatus.INQUIRY ? { status: LeadStatus.NEW } : {}),
            },
          }),
          prisma.leadActivity.create({
            data: {
              leadId: recentActive.id,
              kind: LeadActivityKind.AUTO_CAPTURE,
              message: `Terhubung otomatis ke Live Chat [#${input.shortCode}]: ${clippedMsg}`,
            },
          }),
        ]);
        invalidateLeadCaches();
        return recentActive.id;
      }
    }

    // 3. Buat Lead baru otomatis dari Live Chat CS
    const complaintParts = [
      clippedMsg,
      input.botContext?.trim() ? `[Konteks Bot: ${input.botContext.trim().slice(0, 220)}]` : null,
    ].filter(Boolean);

    const created = await prisma.lead.create({
      data: {
        name: input.customerName.trim().slice(0, 100) || `Pengunjung Chat #${input.shortCode}`,
        phone: cleanPhone || null,
        deviceType: "Belum disebutkan (Live Chat)",
        complaint: complaintParts.join("\n") || "Memulai sesi Live Chat CS",
        status: LeadStatus.NEW,
        source: LeadSource.LIVE_CHAT,
        landingPage: cleanPath,
        chatSessionId: input.chatSessionId,
        activities: {
          create: {
            kind: LeadActivityKind.AUTO_CAPTURE,
            message: `Otomatis tercatat dari Live Chat CS [#${input.shortCode}]${
              cleanPath ? ` di ${cleanPath}` : ""
            }`,
          },
        },
      },
      select: { id: true },
    });

    invalidateLeadCaches();
    return created.id;
  } catch (error) {
    console.error("[lead-capture] Gagal auto-sync Live Chat ke Lead:", error);
    return null;
  }
}

export interface CaptureWaClickInput {
  refCode?: string | null;
  visitorId?: string | null;
  source: "DIAGNOSA_WA" | "BOT_WA" | "WA_CLICK";
  pagePath?: string | null;
  deviceType?: string | null;
  serviceSlug?: string | null;
  serviceMode?: "REMOTE" | "OFFLINE" | null;
  complaint?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
}

/**
 * Otomatis mencatat setiap klik tombol WhatsApp di website sebagai INQUIRY (Tanya / Klik WA)
 * lengkap dengan Ref Code unik (`WA-XXXX`) dan deduplikasi 15 menit per visitor.
 */
export async function captureWaClickLead(
  input: CaptureWaClickInput
): Promise<{ id: string; refCode: string; deduplicated: boolean }> {
  const cleanPath = sanitizeLandingPage(input.pagePath);
  const cleanVisitor = input.visitorId?.trim().slice(0, 64) || null;
  const normalizedRef =
    input.refCode && /^WA-[A-Z0-9]{4,6}$/i.test(input.refCode.trim())
      ? input.refCode.trim().toUpperCase()
      : generateWaRefCode(4);

  const sourceEnum: LeadSource =
    input.source === "DIAGNOSA_WA"
      ? LeadSource.DIAGNOSA_WA
      : input.source === "BOT_WA"
        ? LeadSource.BOT_WA
        : LeadSource.WA_CLICK;

  const modeEnum: ServiceMode =
    input.serviceMode === "OFFLINE" ? ServiceMode.OFFLINE : ServiceMode.REMOTE;

  // Idempotensi berdasarkan refCode yang sama
  const byRef = await prisma.lead.findUnique({
    where: { refCode: normalizedRef },
    select: { id: true, refCode: true },
  });
  if (byRef) {
    return { id: byRef.id, refCode: byRef.refCode || normalizedRef, deduplicated: true };
  }

  // Resolve serviceId jika ada serviceSlug
  let validServiceId: string | null = null;
  let resolvedServiceName: string | null = null;
  if (input.serviceSlug?.trim()) {
    const svc = await prisma.service.findUnique({
      where: { slug: input.serviceSlug.trim() },
      select: { id: true, name: true },
    });
    if (svc) {
      validServiceId = svc.id;
      resolvedServiceName = svc.name;
    }
  }

  const deviceLabel =
    input.deviceType?.trim().slice(0, 120) || "Belum disebutkan (Klik WA)";
  const complaintLabel =
    input.complaint?.trim().slice(0, 900) ||
    `Klik tombol WhatsApp${resolvedServiceName ? ` (${resolvedServiceName})` : ""}${
      cleanPath ? ` dari ${cleanPath}` : ""
    }`;

  // Deduplikasi 15 menit per visitorId + halaman + source agar klik berulang tidak membuat duplikat
  if (cleanVisitor) {
    const existingRecent = await prisma.lead.findFirst({
      where: {
        visitorId: cleanVisitor,
        source: sourceEnum,
        landingPage: cleanPath,
        status: LeadStatus.INQUIRY,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, refCode: true },
    });

    if (existingRecent) {
      await prisma.lead.update({
        where: { id: existingRecent.id },
        data: {
          deviceType:
            input.deviceType?.trim() ? deviceLabel : undefined,
          serviceId: validServiceId || undefined,
          serviceMode: modeEnum,
          complaint: complaintLabel,
        },
      });
      return {
        id: existingRecent.id,
        refCode: existingRecent.refCode || normalizedRef,
        deduplicated: true,
      };
    }
  }

  // Pastikan refCode unik
  let finalRef = normalizedRef;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const clash = await prisma.lead.findUnique({
      where: { refCode: finalRef },
      select: { id: true },
    });
    if (!clash) break;
    finalRef = generateWaRefCode(5);
  }

  const created = await prisma.lead.create({
    data: {
      name: `Pengunjung WA #${finalRef}`,
      phone: null,
      deviceType: deviceLabel,
      complaint: complaintLabel,
      serviceId: validServiceId,
      status: LeadStatus.INQUIRY,
      source: sourceEnum,
      refCode: finalRef,
      visitorId: cleanVisitor,
      landingPage: cleanPath,
      utmSource: input.utmSource?.trim().slice(0, 80) || null,
      utmMedium: input.utmMedium?.trim().slice(0, 80) || null,
      utmCampaign: input.utmCampaign?.trim().slice(0, 120) || null,
      serviceMode: modeEnum,
      activities: {
        create: {
          kind: LeadActivityKind.AUTO_CAPTURE,
          message: `Otomatis tercatat saat klik WA [${finalRef}]${
            cleanPath ? ` dari ${cleanPath}` : ""
          }`,
        },
      },
    },
    select: { id: true, refCode: true },
  });

  invalidateLeadCaches();
  return {
    id: created.id,
    refCode: created.refCode || finalRef,
    deduplicated: false,
  };
}

export interface InboundWhatsAppPayload {
  externalMsgId?: string | null;
  fromPhone: string;
  senderName?: string | null;
  text: string;
  ctwaClid?: string | null;
  provider: "META_CLOUD_API" | "GATEWAY";
}

/**
 * Layer B: Menangkap pesan WhatsApp masuk dari Meta Cloud API atau Gateway lokal (Fonnte/Wablas/WAHA).
 * 1) Idempotent berdasarkan externalMsgId (`wamid`).
 * 2) Auto-merge jika pesan memuat `[Ref: WA-XXXX]`.
 * 3) Append aktivitas jika nomor WA sudah punya Lead aktif 7 hari terakhir.
 * 4) Auto-create Lead baru (`WA_INBOUND`, status `NEW`) + notif Telegram.
 */
export async function ingestInboundWhatsAppMessage(
  input: InboundWhatsAppPayload
): Promise<{
  action: "DUPLICATE" | "MERGED_BY_REF" | "APPENDED_TO_ACTIVE" | "CREATED";
  leadId: string | null;
}> {
  const cleanPhone = normalizePhone(input.fromPhone);
  const cleanText = input.text.trim().slice(0, 1000);
  const cleanMsgId = input.externalMsgId?.trim().slice(0, 120) || null;
  const displayName =
    input.senderName?.trim().slice(0, 100) || `Pelanggan WA (${cleanPhone.slice(-4)})`;

  if (!cleanPhone || cleanPhone.length < 9 || !cleanText) {
    return { action: "DUPLICATE", leadId: null };
  }

  // 1. Idempotensi webhook retry
  if (cleanMsgId) {
    const existingByMsg = await prisma.lead.findUnique({
      where: { externalMsgId: cleanMsgId },
      select: { id: true },
    });
    if (existingByMsg) {
      return { action: "DUPLICATE", leadId: existingByMsg.id };
    }
  }

  // 2. Cek apakah pesan mengandung [Ref: WA-XXXX] dari Layer A
  const refCode = extractWaRefCode(cleanText);
  if (refCode) {
    const matchedInquiry = await prisma.lead.findUnique({
      where: { refCode },
      include: { service: { select: { name: true } } },
    });

    if (matchedInquiry) {
      const shouldPromote = matchedInquiry.status === LeadStatus.INQUIRY;
      const shouldReplaceName = matchedInquiry.name.startsWith("Pengunjung WA #");

      await prisma.$transaction([
        prisma.lead.update({
          where: { id: matchedInquiry.id },
          data: {
            ...(shouldReplaceName ? { name: displayName } : {}),
            phone: matchedInquiry.phone || cleanPhone,
            complaint: cleanText,
            ...(shouldPromote ? { status: LeadStatus.NEW } : {}),
            ...(cleanMsgId && !matchedInquiry.externalMsgId
              ? { externalMsgId: cleanMsgId }
              : {}),
            ...(input.ctwaClid ? { ctwaClid: input.ctwaClid.slice(0, 160) } : {}),
          },
        }),
        prisma.leadActivity.create({
          data: {
            leadId: matchedInquiry.id,
            kind: LeadActivityKind.AUTO_CAPTURE,
            message: `Auto-merge dari WA Masuk (${input.provider}) via [${refCode}]: ${cleanText}`,
          },
        }),
      ]);

      invalidateLeadCaches();
      if (shouldPromote) {
        await notifyNewLead({
          id: matchedInquiry.id,
          name: shouldReplaceName ? displayName : matchedInquiry.name,
          phone: cleanPhone,
          deviceType: matchedInquiry.deviceType,
          complaint: cleanText,
          serviceName: matchedInquiry.service?.name,
        });
      }

      return { action: "MERGED_BY_REF", leadId: matchedInquiry.id };
    }
  }

  // 3. Cek apakah nomor WA yang sama sudah punya Lead aktif dalam 7 hari terakhir
  const activeLead = await prisma.lead.findFirst({
    where: {
      phone: cleanPhone,
      status: { in: [LeadStatus.INQUIRY, LeadStatus.NEW, LeadStatus.CONTACTED, LeadStatus.SCHEDULED] },
      createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true },
  });

  if (activeLead) {
    await prisma.$transaction([
      ...(activeLead.status === LeadStatus.INQUIRY
        ? [
            prisma.lead.update({
              where: { id: activeLead.id },
              data: { status: LeadStatus.NEW },
            }),
          ]
        : []),
      prisma.leadActivity.create({
        data: {
          leadId: activeLead.id,
          kind: LeadActivityKind.AUTO_CAPTURE,
          message: `Pesan WA masuk (${input.provider}): ${cleanText}`,
        },
      }),
    ]);
    invalidateLeadCaches();
    return { action: "APPENDED_TO_ACTIVE", leadId: activeLead.id };
  }

  // 4. Auto-create Lead baru untuk chat WA masuk langsung (tanpa lewat web / dari IG / TikTok)
  const created = await prisma.lead.create({
    data: {
      name: displayName,
      phone: cleanPhone,
      deviceType: "Belum disebutkan (WA Masuk)",
      complaint: cleanText,
      status: LeadStatus.NEW,
      source: LeadSource.WA_INBOUND,
      externalMsgId: cleanMsgId,
      ctwaClid: input.ctwaClid?.slice(0, 160) || null,
      activities: {
        create: {
          kind: LeadActivityKind.AUTO_CAPTURE,
          message: `Otomatis tercatat dari pesan WA masuk (${input.provider})`,
        },
      },
    },
    select: { id: true },
  });

  invalidateLeadCaches();
  await notifyNewLead({
    id: created.id,
    name: displayName,
    phone: cleanPhone,
    deviceType: "Belum disebutkan (WA Masuk)",
    complaint: cleanText,
  });

  return { action: "CREATED", leadId: created.id };
}
