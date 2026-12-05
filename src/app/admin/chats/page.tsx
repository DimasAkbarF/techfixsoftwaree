import * as React from "react";
import { requireAdminSession } from "@/lib/admin-auth";
import { cleanupExpiredChatSessions } from "@/lib/chat-session";
import { getCachedAdminServices } from "@/lib/admin-data";
import { getEffectiveQuickTemplates } from "@/lib/quick-templates";
import { prisma } from "@/lib/prisma";
import { ChatInbox, type AdminChatSummary } from "./chat-inbox";

export const dynamic = "force-dynamic";

export default async function AdminChatsPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  await requireAdminSession();
  await cleanupExpiredChatSessions();

  const [{ session: initialSessionId }, sessions, templates, services] = await Promise.all([
    searchParams,
    prisma.chatSession.findMany({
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
    }),
    getEffectiveQuickTemplates("LIVE_CHAT"),
    getCachedAdminServices(),
  ]);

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

  return (
    <ChatInbox
      initialSessions={initialSessions}
      initialSelectedId={initialSessionId}
      templates={templates}
      services={services.map((s) => ({ id: s.id, name: s.name }))}
    />
  );
}
