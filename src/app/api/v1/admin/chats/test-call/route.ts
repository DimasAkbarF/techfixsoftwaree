import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getChatEscalationConfig,
  normalizeCallMeBotUsername,
  normalizeNtfyTopic,
  triggerCallMeBotVoiceCall,
  triggerNtfyUrgentAlert,
} from "@/lib/chat-escalation";
import { sendTelegramEscalationAlert } from "@/lib/telegram-chat";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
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

  let bodyUsername: string | null = null;
  let bodyNtfyTopic: string | null = null;
  try {
    const body = (await request.json()) as {
      callMeBotUsername?: string;
      ntfyTopic?: string;
    };
    if (typeof body?.callMeBotUsername === "string") {
      bodyUsername = normalizeCallMeBotUsername(body.callMeBotUsername);
    }
    if (typeof body?.ntfyTopic === "string") {
      bodyNtfyTopic = normalizeNtfyTopic(body.ntfyTopic);
    }
  } catch {
    // Opsional jika tidak mengirim body
  }

  const cfg = await getChatEscalationConfig();
  const targetUsername = bodyUsername ?? cfg.callMeBotUsername;
  const targetNtfyTopic = bodyNtfyTopic ?? cfg.ntfyTopic;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const inboxUrl =
    siteUrl && /^https:\/\//i.test(siteUrl) ? `${siteUrl}/admin/chats` : null;

  const [ntfyResult, telegramSent, voiceResult] = await Promise.all([
    targetNtfyTopic
      ? triggerNtfyUrgentAlert({
          topic: targetNtfyTopic,
          title: "TES PANGGILAN LIVE CHAT [#TEST]",
          message: "Alarm nada panggilan HP TechFixSoftware aktif! Siap berdering jika chat CS terabaikan.",
          clickUrl: inboxUrl,
        })
      : Promise.resolve({ ok: false, error: "Topic ntfy belum diisi." }),
    sendTelegramEscalationAlert({
      sessionId: "test",
      shortCode: "TEST",
      customerName: "Tes Sistem Alarm",
      customerPhone: null,
      lastMessageText: "Ini adalah simulasi panggilan Live Chat masuk dari Pengaturan Admin.",
      waitedSec: cfg.chatCallDelaySec,
      attempt: 1,
      maxAttempts: 3,
      voiceCallTriggered: Boolean(targetUsername),
    }),
    targetUsername
      ? triggerCallMeBotVoiceCall({
          username: targetUsername,
          text: "Tes panggilan alarm Live Chat TechFixSoftware berhasil.",
          repeat: 1,
        })
      : Promise.resolve({ ok: false, error: "Username CallMeBot belum diisi." }),
  ]);

  if (!ntfyResult.ok && !voiceResult.ok && !telegramSent) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "TEST_CALL_FAILED",
          message:
            ntfyResult.error ||
            voiceResult.error ||
            "Gagal menghubungi ntfy, CallMeBot, maupun Telegram.",
        },
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      ntfyOk: ntfyResult.ok,
      ntfyError: ntfyResult.ok ? null : ntfyResult.error ?? null,
      ntfyTopic: targetNtfyTopic,
      voiceCallOk: voiceResult.ok,
      voiceCallError: voiceResult.ok ? null : voiceResult.error ?? null,
      telegramSent,
      username: targetUsername,
    },
  });
}
