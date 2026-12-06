import { prisma } from "@/lib/prisma";
import { sendTelegramEscalationAlert } from "@/lib/telegram-chat";

export interface ChatEscalationConfig {
  chatCallEnabled: boolean;
  chatCallDelaySec: number;
  chatCallRepeatSec: number;
  chatWaFallbackSec: number;
  callMeBotUsername: string | null;
  ntfyTopic: string | null;
}

export const DEFAULT_CHAT_ESCALATION_CONFIG: ChatEscalationConfig = {
  chatCallEnabled: true,
  chatCallDelaySec: 60,
  chatCallRepeatSec: 30,
  chatWaFallbackSec: 180,
  callMeBotUsername: null,
  ntfyTopic: null,
};

const MAX_ESCALATION_ATTEMPTS = 3;

export const WA_FALLBACK_SYSTEM_MESSAGE =
  "Mohon maaf, CS kami sedang menangani antrean lain. Agar dibantu lebih cepat, silakan hubungi kami langsung melalui WhatsApp di bawah ini.";

let cachedConfig: { value: ChatEscalationConfig; expiresAt: number } | null = null;

export function invalidateChatEscalationConfigCache(): void {
  cachedConfig = null;
}

export function normalizeCallMeBotUsername(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^@+/, "");
  if (!trimmed) return null;
  if (!/^[A-Za-z0-9_]{3,64}$/.test(trimmed)) return null;
  return `@${trimmed}`;
}

export function normalizeNtfyTopic(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw
    .trim()
    .replace(/^https?:\/\/ntfy\.sh\//i, "")
    .replace(/^\/+|\/+$/g, "");
  if (!trimmed) return null;
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(trimmed)) return null;
  return trimmed;
}

export async function triggerNtfyUrgentAlert(input: {
  topic: string;
  title: string;
  message: string;
  clickUrl?: string | null;
}): Promise<{ ok: boolean; status?: number; error?: string }> {
  const normalized = normalizeNtfyTopic(input.topic);
  if (!normalized) {
    return { ok: false, error: "Topic ntfy tidak valid." };
  }

  const headers: Record<string, string> = {
    "Content-Type": "text/plain; charset=utf-8",
    Title: input.title.replace(/[\r\n]+/g, " ").slice(0, 120),
    Priority: "urgent",
    Tags: "telephone_receiver,rotating_light",
  };

  if (input.clickUrl && /^https:\/\//i.test(input.clickUrl)) {
    headers.Click = input.clickUrl;
    headers.Actions = `view, Buka Inbox Admin, ${input.clickUrl}`;
  }

  try {
    const res = await fetch(`https://ntfy.sh/${encodeURIComponent(normalized)}`, {
      method: "POST",
      headers,
      body: input.message.slice(0, 400),
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) {
      return { ok: false, status: res.status, error: `ntfy HTTP ${res.status}` };
    }
    return { ok: true, status: res.status };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gagal menghubungi ntfy.sh",
    };
  }
}

export async function getChatEscalationConfig(): Promise<ChatEscalationConfig> {
  const now = Date.now();
  if (cachedConfig && cachedConfig.expiresAt > now) {
    return cachedConfig.value;
  }

  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "singleton" },
      select: {
        chatCallEnabled: true,
        chatCallDelaySec: true,
        chatCallRepeatSec: true,
        chatWaFallbackSec: true,
        callMeBotUsername: true,
        ntfyTopic: true,
      },
    });

    const value: ChatEscalationConfig = {
      chatCallEnabled: setting?.chatCallEnabled ?? DEFAULT_CHAT_ESCALATION_CONFIG.chatCallEnabled,
      chatCallDelaySec: Math.min(
        300,
        Math.max(15, setting?.chatCallDelaySec ?? DEFAULT_CHAT_ESCALATION_CONFIG.chatCallDelaySec)
      ),
      chatCallRepeatSec: Math.min(
        180,
        Math.max(
          15,
          setting?.chatCallRepeatSec ?? DEFAULT_CHAT_ESCALATION_CONFIG.chatCallRepeatSec
        )
      ),
      chatWaFallbackSec: Math.min(
        600,
        Math.max(
          0,
          setting?.chatWaFallbackSec ?? DEFAULT_CHAT_ESCALATION_CONFIG.chatWaFallbackSec
        )
      ),
      callMeBotUsername: normalizeCallMeBotUsername(
        setting?.callMeBotUsername ?? process.env.CALLMEBOT_TELEGRAM_USER ?? null
      ),
      ntfyTopic: normalizeNtfyTopic(
        setting?.ntfyTopic ?? process.env.NTFY_CHAT_TOPIC ?? null
      ),
    };

    cachedConfig = { value, expiresAt: now + 15_000 };
    return value;
  } catch (error) {
    console.error("Gagal memuat konfigurasi eskalasi chat:", error);
    return DEFAULT_CHAT_ESCALATION_CONFIG;
  }
}

export async function triggerCallMeBotVoiceCall(input: {
  username: string;
  text: string;
  repeat?: number;
}): Promise<{ ok: boolean; status?: number; error?: string }> {
  const normalizedUser = normalizeCallMeBotUsername(input.username);
  if (!normalizedUser) {
    return { ok: false, error: "Username CallMeBot tidak valid." };
  }

  const cleanText = input.text.replace(/\s+/g, " ").trim().slice(0, 220);
  const url = new URL("https://api.callmebot.com/start.php");
  url.searchParams.set("user", normalizedUser);
  url.searchParams.set("text", cleanText);
  url.searchParams.set("lang", "id-ID-Standard-A");
  url.searchParams.set("rpt", String(Math.min(3, Math.max(1, input.repeat ?? 2))));

  try {
    // CallMeBot start.php melakukan dialing secara sinkron (butuh ~10-18 detik sebelum selesai)
    const res = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });

    const html = await res.text().catch(() => "");
    const plainText = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!res.ok) {
      return { ok: false, status: res.status, error: `CallMeBot HTTP ${res.status}` };
    }

    const errorMatch = plainText.match(/Error:\s*([^\n]{5,180})/i);
    if (errorMatch) {
      return {
        ok: false,
        status: res.status,
        error: `CallMeBot: ${errorMatch[1].trim()}`,
      };
    }

    return { ok: true, status: res.status };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gagal menghubungi CallMeBot",
    };
  }
}

export interface EscalationCheckResult {
  escalated: boolean;
  waFallback: boolean;
  newFallbackMessageCreated: boolean;
}

/**
 * Mengecek apakah sesi chat sudah melewati batas tunggu admin:
 * 1) >= chatCallDelaySec (default 60 dtk) -> CallMeBot Voice Call + Telegram Urgent Alert (ulang maks 3x).
 * 2) >= chatWaFallbackSec (default 180 dtk / 3 mnt) -> Sisipkan pesan SYSTEM saran pindah ke WhatsApp (1x).
 *
 * Aman dipanggil dari polling karena memakai atomic updateMany guard.
 */
export async function checkAndEscalateChatSession(
  sessionId: string
): Promise<EscalationCheckResult> {
  try {
    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        shortCode: true,
        customerName: true,
        customerPhone: true,
        status: true,
        adminTypingUntil: true,
        waitingAdminSince: true,
        escalationCount: true,
        lastEscalatedAt: true,
        waFallbackSentAt: true,
        messages: {
          where: { sender: "CUSTOMER" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { text: true },
        },
      },
    });

    if (!session || session.status !== "OPEN" || !session.waitingAdminSince) {
      return { escalated: false, waFallback: false, newFallbackMessageCreated: false };
    }

    const now = new Date();
    const nowMs = now.getTime();

    // Jangan eskalasi jika admin sedang mengetik balasan
    if (session.adminTypingUntil && session.adminTypingUntil.getTime() > nowMs) {
      return {
        escalated: session.escalationCount > 0,
        waFallback: Boolean(session.waFallbackSentAt),
        newFallbackMessageCreated: false,
      };
    }

    const cfg = await getChatEscalationConfig();
    const elapsedSec = Math.floor((nowMs - session.waitingAdminSince.getTime()) / 1000);
    const lastCustomerText = session.messages[0]?.text ?? null;

    let escalated = session.escalationCount > 0;
    let waFallback = Boolean(session.waFallbackSentAt);
    let newFallbackMessageCreated = false;

    // Tahap 1: Auto-Call / Urgent Escalation (>= 60 dtk)
    if (cfg.chatCallEnabled && elapsedSec >= cfg.chatCallDelaySec) {
      if (session.escalationCount === 0) {
        const claimed = await prisma.chatSession.updateMany({
          where: {
            id: session.id,
            status: "OPEN",
            escalationCount: 0,
            waitingAdminSince: { not: null },
          },
          data: {
            escalationCount: 1,
            lastEscalatedAt: now,
          },
        });

        if (claimed.count === 1) {
          escalated = true;
          const voiceMessage = `Halo admin TechFixSoftware, ada live chat masuk dari ${session.customerName} sudah menunggu satu menit belum dibalas.`;
          const hasCallMeBot = Boolean(cfg.callMeBotUsername);
          const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
          const inboxUrl =
            siteUrl && /^https:\/\//i.test(siteUrl)
              ? `${siteUrl}/admin/chats?session=${encodeURIComponent(session.id)}`
              : null;

          // Kirim ntfy.sh Urgent Priority (instan < 1 dtk) & Telegram Urgent Alert secara paralel
          const fastAlerts: Array<Promise<unknown>> = [
            sendTelegramEscalationAlert({
              sessionId: session.id,
              shortCode: session.shortCode,
              customerName: session.customerName,
              customerPhone: session.customerPhone,
              lastMessageText: lastCustomerText,
              waitedSec: elapsedSec,
              attempt: 1,
              maxAttempts: MAX_ESCALATION_ATTEMPTS,
              voiceCallTriggered: hasCallMeBot,
            }),
          ];

          if (cfg.ntfyTopic) {
            fastAlerts.push(
              triggerNtfyUrgentAlert({
                topic: cfg.ntfyTopic,
                title: `PANGGILAN LIVE CHAT [#${session.shortCode}]`,
                message: `${session.customerName} menunggu belum dibalas!\n"${(lastCustomerText || "Ada pesan baru").slice(0, 180)}"`,
                clickUrl: inboxUrl,
              }).then((r) => {
                if (!r.ok) {
                  console.error("ntfy urgent alert gagal:", r.error);
                }
              })
            );
          }

          await Promise.allSettled(fastAlerts);

          // Jalankan CallMeBot Voice Call (butuh ~10-18 detik karena dialing sinkron)
          if (cfg.callMeBotUsername) {
            const voiceRes = await triggerCallMeBotVoiceCall({
              username: cfg.callMeBotUsername,
              text: voiceMessage,
              repeat: 2,
            });
            if (!voiceRes.ok) {
              console.error("CallMeBot voice call gagal:", voiceRes.error);
            }
          }
        }
      } else if (session.escalationCount < MAX_ESCALATION_ATTEMPTS) {
        const sinceLastMs = session.lastEscalatedAt
          ? nowMs - session.lastEscalatedAt.getTime()
          : Infinity;

        if (sinceLastMs >= cfg.chatCallRepeatSec * 1000) {
          const nextAttempt = session.escalationCount + 1;
          const claimed = await prisma.chatSession.updateMany({
            where: {
              id: session.id,
              status: "OPEN",
              escalationCount: session.escalationCount,
              waitingAdminSince: { not: null },
            },
            data: {
              escalationCount: nextAttempt,
              lastEscalatedAt: now,
            },
          });

          if (claimed.count === 1) {
            escalated = true;
            const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
            const inboxUrl =
              siteUrl && /^https:\/\//i.test(siteUrl)
                ? `${siteUrl}/admin/chats?session=${encodeURIComponent(session.id)}`
                : null;

            const repeatAlerts: Array<Promise<unknown>> = [
              sendTelegramEscalationAlert({
                sessionId: session.id,
                shortCode: session.shortCode,
                customerName: session.customerName,
                customerPhone: session.customerPhone,
                lastMessageText: lastCustomerText,
                waitedSec: elapsedSec,
                attempt: nextAttempt,
                maxAttempts: MAX_ESCALATION_ATTEMPTS,
                voiceCallTriggered: false,
              }),
            ];

            if (cfg.ntfyTopic) {
              repeatAlerts.push(
                triggerNtfyUrgentAlert({
                  topic: cfg.ntfyTopic,
                  title: `DERING #${nextAttempt}/${MAX_ESCALATION_ATTEMPTS} — LIVE CHAT [#${session.shortCode}]`,
                  message: `${session.customerName} masih menunggu balasan Anda!\n"${(lastCustomerText || "Ada pesan baru").slice(0, 180)}"`,
                  clickUrl: inboxUrl,
                })
              );
            }

            await Promise.allSettled(repeatAlerts);
          }
        }
      }
    }

    // Tahap 2: Auto-Fallback Saran WhatsApp (>= 180 dtk / 3 menit)
    if (
      cfg.chatWaFallbackSec > 0 &&
      !session.waFallbackSentAt &&
      elapsedSec >= cfg.chatWaFallbackSec
    ) {
      const claimedFallback = await prisma.chatSession.updateMany({
        where: {
          id: session.id,
          status: "OPEN",
          waFallbackSentAt: null,
          waitingAdminSince: { not: null },
        },
        data: {
          waFallbackSentAt: now,
        },
      });

      if (claimedFallback.count === 1) {
        await prisma.chatMessage.create({
          data: {
            sessionId: session.id,
            sender: "SYSTEM",
            text: WA_FALLBACK_SYSTEM_MESSAGE,
          },
        });
        waFallback = true;
        newFallbackMessageCreated = true;
      }
    }

    return { escalated, waFallback, newFallbackMessageCreated };
  } catch (error) {
    console.error("Gagal mengecek eskalasi sesi chat:", error);
    return { escalated: false, waFallback: false, newFallbackMessageCreated: false };
  }
}

export async function acknowledgeChatEscalation(sessionId: string): Promise<boolean> {
  const updated = await prisma.chatSession.updateMany({
    where: { id: sessionId },
    data: {
      waitingAdminSince: null,
      escalationCount: 0,
      lastEscalatedAt: null,
      waFallbackSentAt: null,
    },
  });
  return updated.count > 0;
}
