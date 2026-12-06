import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createRateLimiter, getClientIp } from "@/lib/rate-limit";
import {
  cleanupExpiredChatSessions,
  generateSessionToken,
  generateShortCode,
  isSessionExpired,
  sanitizePagePath,
  startChatSessionSchema,
} from "@/lib/chat-session";
import { normalizePhone } from "@/lib/phone";
import { sendCustomerMessageToTelegram } from "@/lib/telegram-chat";
import { CS_TEMPLATES } from "@/lib/cs-templates";
import { syncChatSessionToLead } from "@/lib/lead-capture";

export const dynamic = "force-dynamic";

const checkSessionRateLimit = createRateLimiter({
  windowMs: 10 * 60_000,
  max: 8,
  prefix: "tfs_rl:chat_session",
});

async function createUniqueShortCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateShortCode(4);
    const exists = await prisma.chatSession.findUnique({
      where: { shortCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  return generateShortCode(6);
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = await checkSessionRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak permintaan sesi chat. Coba lagi beberapa menit lagi.",
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Format request tidak valid." },
      },
      { status: 422 }
    );
  }

  const parsed = startChatSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Data chat tidak valid.",
        },
      },
      { status: 422 }
    );
  }

  const {
    token,
    customerName,
    customerPhone,
    pagePath,
    botContext,
    initialMessage,
    website,
  } = parsed.data;

  // Honeypot anti-bot: jika terisi, tolak diam-diam tanpa membuat sesi atau mengirim notif Telegram
  if (website && website.trim().length > 0) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "BOT_DETECTED", message: "Permintaan ditolak." },
      },
      { status: 400 }
    );
  }
  const cleanName = customerName.trim();
  const cleanPhone = normalizePhone(customerPhone);
  const cleanPath = sanitizePagePath(pagePath);
  const now = new Date();

  try {
    // Bersihkan sesi yang sudah idle > 5 menit
    await cleanupExpiredChatSessions();

    let session = token
      ? await prisma.chatSession.findUnique({
          where: { token },
        })
      : null;

    if (session && isSessionExpired(session.lastMessageAt)) {
      await prisma.chatSession.delete({ where: { id: session.id } }).catch(() => {});
      session = null;
    }

    let isNewSession = false;

    if (!session) {
      isNewSession = true;
      const newToken = generateSessionToken();
      const shortCode = await createUniqueShortCode();

      session = await prisma.chatSession.create({
        data: {
          token: newToken,
          shortCode,
          customerName: cleanName,
          customerPhone: cleanPhone,
          pagePath: cleanPath,
          mode: "LIVE_CS",
          status: "OPEN",
          unreadByAdmin: 1,
          waitingAdminSince: now,
          escalationCount: 0,
          waFallbackSentAt: null,
          lastMessageAt: now,
          messages: {
            create: [
              {
                sender: "SYSTEM",
                text: "Terhubung dengan Dimas · CS TechFixSoftware.",
              },
              {
                sender: "CS",
                text: CS_TEMPLATES[0].text,
              },
            ],
          },
        },
      });
    } else {
      session = await prisma.chatSession.update({
        where: { id: session.id },
        data: {
          customerName: cleanName,
          customerPhone: cleanPhone,
          pagePath: cleanPath ?? session.pagePath,
          mode: "LIVE_CS",
          status: "OPEN",
          unreadByAdmin: { increment: 1 },
          waitingAdminSince: session.waitingAdminSince ?? now,
          lastMessageAt: now,
        },
      });
    }

    const customerMessage = await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "CUSTOMER",
        text: initialMessage,
      },
    });

    const telegramMsgId = await sendCustomerMessageToTelegram({
      shortCode: session.shortCode,
      customerName: session.customerName,
      customerPhone: session.customerPhone,
      text: initialMessage,
      isNewSession,
      pagePath: session.pagePath,
      botContext: botContext?.trim() || null,
    });

    if (telegramMsgId !== null) {
      await prisma.chatMessage.update({
        where: { id: customerMessage.id },
        data: { telegramMsgId },
      });
    }

    // Auto-capture: pastikan setiap sesi Live Chat otomatis tercatat permanen di tabel Lead
    await syncChatSessionToLead({
      chatSessionId: session.id,
      shortCode: session.shortCode,
      customerName: session.customerName,
      customerPhone: session.customerPhone,
      messageText: initialMessage,
      pagePath: session.pagePath,
      botContext: botContext?.trim() || null,
      isNewMessage: !isNewSession,
    });

    const messages = await prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          token: session.token,
          shortCode: session.shortCode,
          customerName: session.customerName,
          customerPhone: session.customerPhone,
          status: session.status,
          messages,
        },
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
      }
    );
  } catch (error) {
    console.error("Gagal membuat sesi Live Chat:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal memulai sesi Live Chat. Silakan coba lagi.",
        },
      },
      { status: 500 }
    );
  }
}
