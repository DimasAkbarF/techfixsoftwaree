import { NextRequest, NextResponse } from "next/server";
import {
  processTelegramIncomingMessage,
  verifyTelegramWebhookSecret,
  type TelegramIncomingMessage,
} from "@/lib/telegram-chat";

export const dynamic = "force-dynamic";

interface TelegramUpdate {
  message?: TelegramIncomingMessage;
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
    await processTelegramIncomingMessage(update.message);
  } catch (error) {
    console.error("Error memproses Telegram webhook:", error);
  }

  return NextResponse.json({ ok: true });
}
