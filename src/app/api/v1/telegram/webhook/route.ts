import { NextRequest, NextResponse } from "next/server";
import {
  processTelegramCallbackQuery,
  processTelegramIncomingMessage,
  verifyTelegramWebhookSecret,
  type TelegramCallbackQuery,
  type TelegramIncomingMessage,
} from "@/lib/telegram-chat";

export const dynamic = "force-dynamic";

interface TelegramUpdate {
  message?: TelegramIncomingMessage;
  callback_query?: TelegramCallbackQuery;
}

export async function POST(request: NextRequest) {
  const secretHeader = request.headers.get("x-telegram-bot-api-secret-token");
  const verification = verifyTelegramWebhookSecret(secretHeader);

  if (!verification.configured) {
    return NextResponse.json(
      { success: false, error: "TELEGRAM_WEBHOOK_SECRET belum dikonfigurasi." },
      { status: 503 }
    );
  }

  if (!verification.valid) {
    return NextResponse.json(
      { success: false, error: "Unauthorized webhook request." },
      { status: 401 }
    );
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  try {
    if (update.message) {
      await processTelegramIncomingMessage(update.message);
    }
    if (update.callback_query) {
      await processTelegramCallbackQuery(update.callback_query);
    }
  } catch (error) {
    console.error("Error memproses Telegram webhook:", error);
  }

  return NextResponse.json({ ok: true });
}
