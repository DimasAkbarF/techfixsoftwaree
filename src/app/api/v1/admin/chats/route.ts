import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { cleanupExpiredChatSessions } from "@/lib/chat-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session?.user) {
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

    const sessions = await prisma.chatSession.findMany({
      orderBy: { lastMessageAt: "desc" },
      take: 60,
      include: {
        lead: { select: { id: true, status: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            sender: true,
            text: true,
            createdAt: true,
          },
        },
      },
    });

    const data = sessions.map((item) => ({
      id: item.id,
      shortCode: item.shortCode,
      customerName: item.customerName,
      customerPhone: item.customerPhone,
      pagePath: item.pagePath,
      status: item.status,
      unreadByAdmin: item.unreadByAdmin,
      lastMessageAt: item.lastMessageAt.toISOString(),
      createdAt: item.createdAt.toISOString(),
      linkedLead: item.lead ? { id: item.lead.id, status: item.lead.status } : null,
      lastMessage: item.messages[0]
        ? {
            id: item.messages[0].id,
            sender: item.messages[0].sender,
            text: item.messages[0].text,
            createdAt: item.messages[0].createdAt.toISOString(),
          }
        : null,
    }));

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    console.error("Gagal memuat daftar Live Chat admin:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal memuat daftar chat." },
      },
      { status: 500 }
    );
  }
}
