import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  formatTelegramTemplatesHelp,
  getTelegramBotCommandsPayload,
  resolveNamedCsCommand,
} from "@/lib/cs-templates";
import { getEffectiveQuickTemplates } from "@/lib/quick-templates";

export function escapeTelegramHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getTelegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return null;
  return { token, chatId };
}

export function verifyTelegramWebhookSecret(headerToken: string | null): {
  configured: boolean;
  valid: boolean;
} {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!expected) {
    return { configured: false, valid: false };
  }
  if (!headerToken) {
    return { configured: true, valid: false };
  }
  const a = Buffer.from(headerToken);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return { configured: true, valid: false };
  }
  return { configured: true, valid: crypto.timingSafeEqual(a, b) };
}

export function isAuthorizedTelegramChat(chatId: number | string | undefined): boolean {
  const expected = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!expected || chatId === undefined) return false;
  return String(chatId) === expected;
}

interface ForwardCustomerMessageInput {
  shortCode: string;
  customerName: string;
  customerPhone?: string | null;
  text: string;
  isNewSession: boolean;
  pagePath?: string | null;
  botContext?: string | null;
}

/**
 * Mengirim pesan customer ke Telegram Admin.
 * Mengembalikan `message_id` Telegram agar balasan Reply admin bisa dipetakan balik ke sesi chat.
 */
export async function sendCustomerMessageToTelegram(
  input: ForwardCustomerMessageInput
): Promise<number | null> {
  const cfg = getTelegramConfig();
  if (!cfg) return null;

  const safeName = escapeTelegramHtml(input.customerName || "Pengunjung");
  const safePhone = input.customerPhone ? escapeTelegramHtml(input.customerPhone) : null;
  const safeCode = escapeTelegramHtml(input.shortCode);
  const safeText = escapeTelegramHtml(input.text);

  let html: string;
  if (input.isNewSession) {
    const lines = [
      `<b>💬 Live Chat Baru [#${safeCode}]</b>`,
      `👤 <b>${safeName}</b>${safePhone ? ` · 📱 <code>${safePhone}</code>` : ""}`,
      input.pagePath ? `🔗 <code>${escapeTelegramHtml(input.pagePath)}</code>` : null,
      input.botContext
        ? `📋 Konteks bot: <i>${escapeTelegramHtml(input.botContext)}</i>`
        : null,
      "",
      `"${safeText}"`,
      "",
      `↩️ <i>Reply pesan ini untuk membalas ${safeName}.</i>`,
      `💡 <i>Ketik <code>/templates</code> untuk balasan cepat atau <code>/tutup</code> untuk akhiri sesi.</i>`,
    ].filter((line): line is string => line !== null);
    html = lines.join("\n");
  } else {
    html = `<b>💬 [#${safeCode}] ${safeName}${safePhone ? ` (${safePhone})` : ""}:</b>\n"${safeText}"`;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cfg.chatId,
        text: html,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      console.error("Telegram sendMessage gagal:", res.status);
      return null;
    }

    const payload = (await res.json()) as {
      ok?: boolean;
      result?: { message_id?: number };
    };
    return typeof payload.result?.message_id === "number"
      ? payload.result.message_id
      : null;
  } catch (error) {
    console.error("Gagal mengirim pesan Live Chat ke Telegram:", error);
    return null;
  }
}

export async function reactTelegramMessage(
  chatId: number | string,
  messageId: number,
  emoji = "👍"
): Promise<void> {
  const cfg = getTelegramConfig();
  if (!cfg) return;

  try {
    await fetch(`https://api.telegram.org/bot${cfg.token}/setMessageReaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        reaction: [{ type: "emoji", emoji }],
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Silent fail
  }
}

export async function sendTelegramFeedback(
  text: string,
  replyToMessageId?: number
): Promise<void> {
  const cfg = getTelegramConfig();
  if (!cfg) return;

  try {
    await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cfg.chatId,
        text,
        parse_mode: "HTML",
        reply_to_message_id: replyToMessageId,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Silent fail
  }
}

export interface EscalationTelegramAlertInput {
  sessionId: string;
  shortCode: string;
  customerName: string;
  customerPhone?: string | null;
  lastMessageText?: string | null;
  waitedSec: number;
  attempt: number;
  maxAttempts: number;
  voiceCallTriggered?: boolean;
}

/**
 * Mengirim peringatan urgent ke Telegram dengan tombol inline untuk mematikan alarm/eskalasi.
 */
export async function sendTelegramEscalationAlert(
  input: EscalationTelegramAlertInput
): Promise<boolean> {
  const cfg = getTelegramConfig();
  if (!cfg) return false;

  const safeCode = escapeTelegramHtml(input.shortCode);
  const safeName = escapeTelegramHtml(input.customerName || "Pengunjung");
  const safePhone = input.customerPhone ? escapeTelegramHtml(input.customerPhone) : null;
  const safeMsg = input.lastMessageText
    ? escapeTelegramHtml(input.lastMessageText.slice(0, 200))
    : null;

  const minutes = Math.floor(input.waitedSec / 60);
  const seconds = input.waitedSec % 60;
  const waitLabel =
    minutes > 0
      ? seconds > 0
        ? `${minutes} menit ${seconds} detik`
        : `${minutes} menit`
      : `${seconds} detik`;

  const header =
    input.attempt <= 1
      ? `🚨 <b>PANGGILAN LIVE CHAT [#${safeCode}]</b>`
      : `🔔 <b>DERING #${input.attempt}/${input.maxAttempts} — LIVE CHAT [#${safeCode}]</b>`;

  const lines = [
    header,
    `👤 <b>${safeName}</b>${safePhone ? ` · 📱 <code>${safePhone}</code>` : ""}`,
    `⏱ Menunggu <b>${waitLabel}</b> belum dibalas!`,
    safeMsg ? `\n"${safeMsg}"` : null,
    input.voiceCallTriggered
      ? `\n📞 <i>Voice call Telegram (CallMeBot) sedang dipanggil ke HP Anda.</i>`
      : null,
    `\n↩️ <i>Balas pesan customer di atas atau ketik <code>/balas ${safeCode} pesan</code>.</i>`,
  ].filter((line): line is string => line !== null);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const inlineButtons: Array<{ text: string; callback_data?: string; url?: string }> = [
    {
      text: "✅ Saya Ambil / Matikan Alarm",
      callback_data: `ack_call:${input.sessionId}`,
    },
  ];
  if (siteUrl && /^https:\/\//i.test(siteUrl)) {
    inlineButtons.push({
      text: "🔗 Buka Inbox Admin",
      url: `${siteUrl}/admin/chats?session=${encodeURIComponent(input.sessionId)}`,
    });
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: cfg.chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [inlineButtons],
        },
      }),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch (error) {
    console.error("Gagal mengirim escalation alert ke Telegram:", error);
    return false;
  }
}

export async function answerTelegramCallbackQuery(
  callbackQueryId: string,
  text: string
): Promise<void> {
  const cfg = getTelegramConfig();
  if (!cfg) return;

  try {
    await fetch(`https://api.telegram.org/bot${cfg.token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text,
        show_alert: false,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Silent fail
  }
}

export interface TelegramCallbackQuery {
  id?: string;
  data?: string;
  message?: {
    message_id?: number;
    chat?: {
      id?: number;
    };
  };
}

export async function processTelegramCallbackQuery(
  cb: TelegramCallbackQuery | undefined
): Promise<void> {
  if (!cb?.id || !cb.data) return;
  const chatId = cb.message?.chat?.id;
  if (!isAuthorizedTelegramChat(chatId)) return;

  if (cb.data.startsWith("ack_call:")) {
    const sessionId = cb.data.slice("ack_call:".length).trim();
    if (!sessionId) {
      await answerTelegramCallbackQuery(cb.id, "Sesi tidak valid.");
      return;
    }

    if (sessionId === "test") {
      await answerTelegramCallbackQuery(cb.id, "✅ Tes alarm berhasil dimatikan!");
      return;
    }

    try {
      const updated = await prisma.chatSession.updateMany({
        where: { id: sessionId },
        data: {
          waitingAdminSince: null,
          escalationCount: 0,
          lastEscalatedAt: null,
          waFallbackSentAt: null,
        },
      });

      if (updated.count > 0) {
        await answerTelegramCallbackQuery(
          cb.id,
          "✅ Alarm dimatikan! Silakan balas chat customer."
        );
        if (cb.message?.message_id) {
          await reactTelegramMessage(chatId!, cb.message.message_id, "👍");
        }
      } else {
        await answerTelegramCallbackQuery(cb.id, "Sesi chat sudah berakhir atau ditutup.");
      }
    } catch (error) {
      console.error("Gagal memproses ack_call Telegram:", error);
      await answerTelegramCallbackQuery(cb.id, "Gagal mematikan alarm.");
    }
  }
}

export interface TelegramIncomingMessage {
  message_id?: number;
  text?: string;
  chat?: {
    id?: number;
  };
  reply_to_message?: {
    message_id?: number;
  };
}

let commandMenuSynced = false;

async function syncTelegramCommandMenu(): Promise<void> {
  if (commandMenuSynced) return;
  const cfg = getTelegramConfig();
  if (!cfg) return;

  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.token}/setMyCommands`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        commands: getTelegramBotCommandsPayload(),
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      commandMenuSynced = true;
    }
  } catch {
    // Silent fail
  }
}

/**
 * Memproses pesan masuk dari admin Telegram (dipakai bersama oleh Webhook dan Local getUpdates).
 */
export async function processTelegramIncomingMessage(
  msg: TelegramIncomingMessage | undefined
): Promise<void> {
  const chatId = msg?.chat?.id;
  const messageId = msg?.message_id;
  const rawText = msg?.text?.trim();

  if (!msg || !rawText || chatId === undefined || messageId === undefined) return;
  if (!isAuthorizedTelegramChat(chatId)) return;

  // Tampilkan daftar shortcut template saat admin ketik /templates, /menu, /help, atau /start
  if (/^\/(templates?|menu|help|start)\b/i.test(rawText)) {
    await syncTelegramCommandMenu();
    await sendTelegramFeedback(formatTelegramTemplatesHelp(), messageId);
    return;
  }

  let targetSession: { id: string; shortCode: string; customerName: string } | null = null;
  let replyText = rawText;
  let isCloseCommand = false;
  let matchedTemplateLabel: string | null = null;
  let blockedByMultipleOpen: Array<{ shortCode: string; customerName: string }> | null = null;

  const closeWithCodeMatch = rawText.match(/^\/tutup\s+#?([A-Za-z0-9]{4,6})$/i);
  const replyWithCodeMatch = rawText.match(/^\/balas\s+#?([A-Za-z0-9]{4,6})\s+([\s\S]+)$/i);

  // Cek template DB terlebih dahulu agar editan dari /admin/settings langsung berlaku di Telegram
  let namedTemplate = resolveNamedCsCommand(rawText);
  const slashCmdMatch = rawText.match(/^\/([a-z0-9_]+)(?:\s+#?([A-Za-z0-9]{4,6}))?$/i);
  if (slashCmdMatch) {
    const cmdKey = slashCmdMatch[1].toLowerCase();
    const codeArg = slashCmdMatch[2] ? slashCmdMatch[2].toUpperCase() : null;
    const dbTemplates = await getEffectiveQuickTemplates("LIVE_CHAT");
    const dbMatch = dbTemplates.find((tpl) => tpl.command.toLowerCase() === cmdKey);
    if (dbMatch) {
      namedTemplate = {
        template: {
          command: dbMatch.command,
          aliases: [],
          label: dbMatch.label,
          description: dbMatch.description || dbMatch.label,
          text: dbMatch.text,
        },
        sessionCode: codeArg,
      };
    }
  }

  async function resolveSingleOpenOrWarn() {
    const openSessions = await prisma.chatSession.findMany({
      where: { status: "OPEN" },
      orderBy: { lastMessageAt: "desc" },
      take: 5,
      select: { id: true, shortCode: true, customerName: true },
    });
    if (openSessions.length === 1) {
      return openSessions[0];
    }
    if (openSessions.length > 1) {
      blockedByMultipleOpen = openSessions;
    }
    return null;
  }

  if (closeWithCodeMatch) {
    isCloseCommand = true;
    const code = closeWithCodeMatch[1].toUpperCase();
    targetSession = await prisma.chatSession.findUnique({
      where: { shortCode: code },
      select: { id: true, shortCode: true, customerName: true },
    });
  } else if (replyWithCodeMatch) {
    const code = replyWithCodeMatch[1].toUpperCase();
    replyText = replyWithCodeMatch[2].trim();
    targetSession = await prisma.chatSession.findUnique({
      where: { shortCode: code },
      select: { id: true, shortCode: true, customerName: true },
    });
  } else if (namedTemplate) {
    replyText = namedTemplate.template.text;
    matchedTemplateLabel = namedTemplate.template.label;

    if (namedTemplate.sessionCode) {
      targetSession = await prisma.chatSession.findUnique({
        where: { shortCode: namedTemplate.sessionCode },
        select: { id: true, shortCode: true, customerName: true },
      });
    } else if (msg.reply_to_message?.message_id) {
      const linked = await prisma.chatMessage.findFirst({
        where: { telegramMsgId: msg.reply_to_message.message_id },
        select: {
          session: {
            select: { id: true, shortCode: true, customerName: true },
          },
        },
      });
      targetSession = linked?.session ?? null;
    } else {
      targetSession = await resolveSingleOpenOrWarn();
    }
  } else if (rawText.startsWith("/") && !/^\/tutup$/i.test(rawText)) {
    await sendTelegramFeedback(
      `❓ Command <code>${escapeTelegramHtml(
        rawText.split(/\s+/)[0]
      )}</code> tidak dikenali.\n\n${formatTelegramTemplatesHelp()}`,
      messageId
    );
    return;
  } else if (msg.reply_to_message?.message_id) {
    const linked = await prisma.chatMessage.findFirst({
      where: { telegramMsgId: msg.reply_to_message.message_id },
      select: {
        session: {
          select: { id: true, shortCode: true, customerName: true },
        },
      },
    });
    targetSession = linked?.session ?? null;
    if (/^\/tutup$/i.test(rawText)) {
      isCloseCommand = true;
    }
  } else {
    if (/^\/tutup$/i.test(rawText)) {
      isCloseCommand = true;
    }
    targetSession = await resolveSingleOpenOrWarn();
  }

  if (blockedByMultipleOpen) {
    const listText = (blockedByMultipleOpen as Array<{ shortCode: string; customerName: string }>)
      .map((s) => `• <code>#${escapeTelegramHtml(s.shortCode)}</code> — ${escapeTelegramHtml(s.customerName)}`)
      .join("\n");
    await sendTelegramFeedback(
      `⚠️ Ada beberapa customer sedang aktif bersamaan:\n${listText}\n\nSilakan <b>Reply</b> pesan customer yang dituju atau ketik <code>/balas KODE pesan</code> agar tidak salah kirim.`,
      messageId
    );
    return;
  }

  if (!targetSession) {
    await sendTelegramFeedback(
      "⚠️ Tidak ada sesi Live Chat aktif. Tunggu pesan customer masuk atau gunakan <code>/balas KODE pesan</code>.",
      messageId
    );
    return;
  }

  if (isCloseCommand) {
    await prisma.$transaction([
      prisma.chatSession.update({
        where: { id: targetSession.id },
        data: {
          status: "CLOSED",
          unreadByAdmin: 0,
          waitingAdminSince: null,
          escalationCount: 0,
          lastEscalatedAt: null,
          waFallbackSentAt: null,
          lastMessageAt: new Date(),
        },
      }),
      prisma.chatMessage.create({
        data: {
          sessionId: targetSession.id,
          sender: "SYSTEM",
          text: "Sesi Live Chat telah ditutup oleh CS. Anda dapat kembali bertanya ke Asisten FAQ kapan saja.",
        },
      }),
    ]);

    await sendTelegramFeedback(
      `✅ Sesi <b>[#${escapeTelegramHtml(targetSession.shortCode)}]</b> (${escapeTelegramHtml(
        targetSession.customerName
      )}) ditutup.`,
      messageId
    );
    return;
  }

  const trimmedReply = replyText.slice(0, 1200);
  if (!trimmedReply) return;

  await prisma.$transaction([
    prisma.chatMessage.create({
      data: {
        sessionId: targetSession.id,
        sender: "CS",
        text: trimmedReply,
      },
    }),
    prisma.chatSession.update({
      where: { id: targetSession.id },
      data: {
        status: "OPEN",
        unreadByAdmin: 0,
        adminTypingUntil: null,
        waitingAdminSince: null,
        escalationCount: 0,
        lastEscalatedAt: null,
        waFallbackSentAt: null,
        lastMessageAt: new Date(),
      },
    }),
  ]);

  await reactTelegramMessage(chatId, messageId, "👍");

  if (matchedTemplateLabel) {
    await sendTelegramFeedback(
      `📤 <b>[#${escapeTelegramHtml(targetSession.shortCode)}]</b> <i>(${escapeTelegramHtml(
        matchedTemplateLabel
      )})</i>:\n"${escapeTelegramHtml(trimmedReply)}"`,
      messageId
    );
  }
}

// State in-memory untuk sinkronisasi getUpdates di mode dev lokal (localhost)
const localSyncState = {
  offset: 0,
  lastPollAt: 0,
  inFlight: false,
  webhookActive: false,
};

/**
 * Di lingkungan lokal (`NODE_ENV !== "production"`), Telegram tidak bisa memanggil webhook localhost.
 * Fungsi ini mengambil balasan admin via `getUpdates` dengan throttle 2 detik agar tes lokal tetap real-time.
 */
export async function syncTelegramUpdatesIfLocal(): Promise<void> {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") return;
  if (localSyncState.webhookActive || localSyncState.inFlight) return;

  const now = Date.now();
  if (now - localSyncState.lastPollAt < 2000) return;

  const cfg = getTelegramConfig();
  if (!cfg) return;

  localSyncState.inFlight = true;
  localSyncState.lastPollAt = now;

  try {
    const url = new URL(`https://api.telegram.org/bot${cfg.token}/getUpdates`);
    url.searchParams.set("timeout", "0");
    url.searchParams.set("limit", "20");
    url.searchParams.set("allowed_updates", JSON.stringify(["message", "callback_query"]));
    if (localSyncState.offset > 0) {
      url.searchParams.set("offset", String(localSyncState.offset));
    }

    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (res.status === 409) {
      // Webhook sudah aktif di server lain → hentikan local getUpdates agar tidak konflik
      localSyncState.webhookActive = true;
      return;
    }

    if (!res.ok) return;

    const payload = (await res.json()) as {
      ok?: boolean;
      result?: Array<{
        update_id: number;
        message?: TelegramIncomingMessage;
        callback_query?: TelegramCallbackQuery;
      }>;
    };

    if (!payload.ok || !Array.isArray(payload.result) || payload.result.length === 0) {
      return;
    }

    for (const update of payload.result) {
      if (update.message) {
        await processTelegramIncomingMessage(update.message);
      }
      if (update.callback_query) {
        await processTelegramCallbackQuery(update.callback_query);
      }
      if (update.update_id >= localSyncState.offset) {
        localSyncState.offset = update.update_id + 1;
      }
    }
  } catch {
    // Silent fail agar polling customer tidak terganggu
  } finally {
    localSyncState.inFlight = false;
  }
}
