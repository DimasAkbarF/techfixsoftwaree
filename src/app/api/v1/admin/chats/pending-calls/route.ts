import { after, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  checkAndEscalateChatSession,
  getChatEscalationConfig,
} from "@/lib/chat-escalation";
import { cleanupExpiredChatSessions } from "@/lib/chat-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin?.user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." },
      },
      { status: 401 }
    );
  }

  try {
    await cleanupExpiredChatSessions();
    const cfg = await getChatEscalationConfig();

    if (!cfg.chatCallEnabled) {
      return NextResponse.json(
        { success: true, data: { enabled: false, delaySec: cfg.chatCallDelaySec, calls: [] } },
        { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    const cutoff = new Date(Date.now() - cfg.chatCallDelaySec * 1000);
    const sessions = await prisma.chatSession.findMany({
      where: {
        status: "OPEN",
        waitingAdminSince: { lte: cutoff },
      },
      orderBy: { waitingAdminSince: "asc" },
      take: 10,
      select: {
        id: true,
        shortCode: true,
        customerName: true,
        customerPhone: true,
        waitingAdminSince: true,
        escalationCount: true,
        adminTypingUntil: true,
        messages: {
          where: { sender: "CUSTOMER" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { text: true },
        },
      },
    });

    const nowMs = Date.now();
    const activeCalls = sessions.filter(
      (s) => !s.adminTypingUntil || s.adminTypingUntil.getTime() <= nowMs
    );

    // Pastikan eskalasi Telegram / CallMeBot juga terpicu walau customer menutup tab (non-blocking)
    if (activeCalls.length > 0) {
      const idsToCheck = activeCalls.map((s) => s.id);
      after(async () => {
        await Promise.allSettled(
          idsToCheck.map((sessionId) => checkAndEscalateChatSession(sessionId))
        );
      });
    }

    const calls = activeCalls.map((s) => ({
      id: s.id,
      shortCode: s.shortCode,
      customerName: s.customerName,
      customerPhone: s.customerPhone,
      waitingSince: s.waitingAdminSince!.toISOString(),
      waitedSec: Math.max(
        cfg.chatCallDelaySec,
        Math.floor((nowMs - s.waitingAdminSince!.getTime()) / 1000)
      ),
      lastMessageText: s.messages[0]?.text ?? "",
      escalationCount: Math.max(1, s.escalationCount),
    }));

    return NextResponse.json(
      {
        success: true,
        data: {
          enabled: true,
          delaySec: cfg.chatCallDelaySec,
          calls,
        },
      },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    console.error("Gagal memuat pending calls Live Chat:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal mengecek panggilan Live Chat." },
      },
      { status: 500 }
    );
  }
}
