import * as React from "react";
import { requireAdminSession } from "@/lib/admin-auth";
import { cleanupExpiredChatSessions } from "@/lib/chat-session";
import { prisma } from "@/lib/prisma";
import { ChatInbox, type AdminChatSummary } from "./chat-inbox";

export const dynamic = "force-dynamic";

export default async function AdminChatsPage() {
  await requireAdminSession();
  await cleanupExpiredChatSessions();

  const sessions = await prisma.chatSession.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 60,
    include: {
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

  const initialSessions: AdminChatSummary[] = sessions.map((item) => ({
    id: item.id,
    shortCode: item.shortCode,
    customerName: item.customerName,
    customerPhone: item.customerPhone,
    pagePath: item.pagePath,
    status: item.status,
    unreadByAdmin: item.unreadByAdmin,
    lastMessageAt: item.lastMessageAt.toISOString(),
    createdAt: item.createdAt.toISOString(),
    lastMessage: item.messages[0]
      ? {
          id: item.messages[0].id,
          sender: item.messages[0].sender,
          text: item.messages[0].text,
          createdAt: item.messages[0].createdAt.toISOString(),
        }
      : null,
  }));

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--color-border)] pb-4">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--color-primary)]">
          Live Chat CS
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Balas pesan customer dari website secara langsung di sini atau cukup Reply notifikasi di Telegram.
        </p>
      </div>

      <ChatInbox initialSessions={initialSessions} />
    </div>
  );
}
