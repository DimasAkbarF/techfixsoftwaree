import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createRateLimiter, getClientIp } from "@/lib/rate-limit";
import {
  isSessionExpired,
  sendCustomerMessageSchema,
} from "@/lib/chat-session";
import {
  sendCustomerMessageToTelegram,
  syncTelegramUpdatesIfLocal,
} from "@/lib/telegram-chat";
import { checkAndEscalateChatSession } from "@/lib/chat-escalation";
import { syncChatSessionToLead } from "@/lib/lead-capture";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const checkReadRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 90,
  prefix: "tfs_rl:chat_read",
});

const checkSendRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  prefix: "tfs_rl:chat_send",
});

export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = await checkReadRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak permintaan sinkronisasi chat.",
        },
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  const token = request.nextUrl.searchParams.get("token")?.trim();
  const afterRaw = request.nextUrl.searchParams.get("after")?.trim();

  if (!token || token.length < 16 || token.length > 64) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_TOKEN", message: "Token sesi chat tidak valid." },
      },
      { status: 400 }
    );
  }

  let afterDate: Date | undefined;
  if (afterRaw) {
    const parsedDate = new Date(afterRaw);
    if (!Number.isNaN(parsedDate.getTime())) {
      afterDate = parsedDate;
    }
  }

  try {
    // Di lokal (non-production), tarik balasan Telegram via getUpdates agar tes tetap real-time
    await syncTelegramUpdatesIfLocal();

    const session = await prisma.chatSession.findUnique({
      where: { token },
      select: {
        id: true,
        shortCode: true,
        customerName: true,
        status: true,
        mode: true,
        adminTypingUntil: true,
        waitingAdminSince: true,
        escalationCount: true,
        waFallbackSentAt: true,
        lastMessageAt: true,
      },
    });

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Sesi chat tidak ditemukan." },
        },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (isSessionExpired(session.lastMessageAt)) {
      await prisma.chatSession.delete({ where: { id: session.id } }).catch(() => {});
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "SESSION_EXPIRED",
            message: "Sesi chat berakhir karena tidak ada aktivitas selama 5 menit.",
          },
        },
        { status: 410, headers: NO_STORE_HEADERS }
      );
    }

    // Evaluasi otomatis eskalasi 60 detik (CallMeBot + Telegram Urgent) & 180 detik (saran WA)
    // Jalankan di background via after() agar polling customer tetap cepat (<100ms) walau CallMeBot butuh ~15 detik
    if (session.status === "OPEN" && session.waitingAdminSince) {
      after(async () => {
        await checkAndEscalateChatSession(session.id);
      });
    }

    const escalationState = {
      escalated: session.escalationCount > 0,
      waFallback: Boolean(session.waFallbackSentAt),
    };

    const messages = await prisma.chatMessage.findMany({
      where: {
        sessionId: session.id,
        ...(afterDate ? { createdAt: { gt: afterDate } } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    });

    const adminTyping = Boolean(
      session.status === "OPEN" &&
        session.adminTypingUntil &&
        session.adminTypingUntil.getTime() > Date.now()
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          shortCode: session.shortCode,
          customerName: session.customerName,
          status: session.status,
          mode: session.mode,
          adminTyping,
          escalated: escalationState.escalated,
          waFallback: escalationState.waFallback,
          lastMessageAt: session.lastMessageAt.toISOString(),
          messages,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error("Gagal mengambil pesan Live Chat:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal memuat pesan chat." },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = await checkSendRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak pesan dalam waktu singkat. Coba lagi sebentar lagi.",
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

  const parsed = sendCustomerMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Pesan tidak valid.",
        },
      },
      { status: 422 }
    );
  }

  const { token, text } = parsed.data;

  try {
    // Di lokal (non-production), tarik balasan Telegram via getUpdates agar tes tetap real-time
    await syncTelegramUpdatesIfLocal();

    const session = await prisma.chatSession.findUnique({
      where: { token },
    });

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Sesi Live Chat tidak ditemukan." },
        },
        { status: 404 }
      );
    }

    if (isSessionExpired(session.lastMessageAt)) {
      await prisma.chatSession.delete({ where: { id: session.id } }).catch(() => {});
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "SESSION_EXPIRED",
            message: "Sesi chat berakhir karena tidak ada aktivitas selama 5 menit.",
          },
        },
        { status: 410, headers: NO_STORE_HEADERS }
      );
    }

    if (session.status === "CLOSED") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "SESSION_CLOSED",
            message: "Sesi Live Chat sudah ditutup oleh CS.",
          },
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    const now = new Date();

    const message = await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "CUSTOMER",
        text,
      },
      select: {
        id: true,
        sender: true,
        text: true,
        createdAt: true,
      },
    });

    await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        status: "OPEN",
        mode: "LIVE_CS",
        unreadByAdmin: { increment: 1 },
        waitingAdminSince: session.waitingAdminSince ?? now,
        lastMessageAt: now,
      },
    });

    const telegramMsgId = await sendCustomerMessageToTelegram({
      shortCode: session.shortCode,
      customerName: session.customerName,
      customerPhone: session.customerPhone,
      text,
      isNewSession: false,
      pagePath: session.pagePath,
    });

    if (telegramMsgId !== null) {
      await prisma.chatMessage.update({
        where: { id: message.id },
        data: { telegramMsgId },
      });
    }

    // Auto-capture: log pesan lanjutan ke riwayat Lead agar tersimpan permanen
    await syncChatSessionToLead({
      chatSessionId: session.id,
      shortCode: session.shortCode,
      customerName: session.customerName,
      customerPhone: session.customerPhone,
      messageText: text,
      pagePath: session.pagePath,
      isNewMessage: true,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          status: "OPEN",
          message,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Gagal mengirim pesan Live Chat:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal mengirim pesan. Coba lagi." },
      },
      { status: 500 }
    );
  }
}
