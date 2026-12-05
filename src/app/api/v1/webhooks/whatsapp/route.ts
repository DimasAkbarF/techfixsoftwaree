import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ingestInboundWhatsAppMessage, type InboundWhatsAppPayload } from "@/lib/lead-capture";

export const dynamic = "force-dynamic";

function timingSafeMatch(expected: string, actual: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret || !signatureHeader) return false;
  const expected = `sha256=${crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex")}`;
  return timingSafeMatch(expected, signatureHeader.trim());
}

function verifyGatewaySecret(request: NextRequest, bodyObj: Record<string, unknown>): boolean {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET?.trim();
  if (!secret) return false;
  const headerToken =
    request.headers.get("x-webhook-secret")?.trim() ||
    request.headers.get("x-wa-secret")?.trim() ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ||
    request.nextUrl.searchParams.get("secret")?.trim() ||
    (typeof bodyObj.secret === "string" ? bodyObj.secret.trim() : "");
  if (!headerToken) return false;
  return timingSafeMatch(secret, headerToken);
}

interface MetaWebhookBody {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      value?: {
        contacts?: Array<{
          wa_id?: string;
          profile?: { name?: string };
        }>;
        messages?: Array<{
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
          button?: { text?: string };
          interactive?: {
            button_reply?: { title?: string };
            list_reply?: { title?: string };
          };
          caption?: string;
          referral?: { ctwa_clid?: string };
        }>;
      };
    }>;
  }>;
}

function parseMetaCloudPayload(body: MetaWebhookBody): InboundWhatsAppPayload[] {
  const results: InboundWhatsAppPayload[] = [];
  if (body.object !== "whatsapp_business_account" || !Array.isArray(body.entry)) {
    return results;
  }

  for (const entry of body.entry) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value || !Array.isArray(value.messages)) continue;

      const nameMap = new Map<string, string>();
      for (const contact of value.contacts ?? []) {
        if (contact.wa_id && contact.profile?.name) {
          nameMap.set(contact.wa_id, contact.profile.name);
        }
      }

      for (const msg of value.messages) {
        const from = msg.from?.trim();
        if (!from) continue;

        const text =
          msg.text?.body ||
          msg.button?.text ||
          msg.interactive?.button_reply?.title ||
          msg.interactive?.list_reply?.title ||
          msg.caption ||
          (msg.type ? `[Pesan ${msg.type}]` : "");

        if (!text.trim()) continue;

        results.push({
          externalMsgId: msg.id || null,
          fromPhone: from,
          senderName: nameMap.get(from) || null,
          text: text.trim(),
          ctwaClid: msg.referral?.ctwa_clid || null,
          provider: "META_CLOUD_API",
        });
      }
    }
  }

  return results;
}

/**
 * Adapter kompatibel dengan gateway WA populer (Fonnte, Wablas, Evolution API, WAHA, custom webhook).
 */
function parseGenericGatewayPayload(body: Record<string, unknown>): InboundWhatsAppPayload | null {
  // Abaikan pesan keluar / grup bila ada indikator
  if (body.fromMe === true || body.isGroup === true) return null;

  const rawFrom =
    (typeof body.sender === "string" && body.sender) ||
    (typeof body.from === "string" && body.from) ||
    (typeof body.phone === "string" && body.phone) ||
    (typeof body.remoteJid === "string" && body.remoteJid) ||
    "";

  const fromPhone = rawFrom.replace(/@.+$/, "").trim();
  if (!fromPhone || rawFrom.includes("@g.us")) return null;

  const text =
    (typeof body.message === "string" && body.message) ||
    (typeof body.text === "string" && body.text) ||
    (typeof body.pesan === "string" && body.pesan) ||
    (typeof body.body === "string" && body.body) ||
    "";

  if (!text.trim()) return null;

  const senderName =
    (typeof body.name === "string" && body.name) ||
    (typeof body.pushName === "string" && body.pushName) ||
    (typeof body.senderName === "string" && body.senderName) ||
    null;

  const externalMsgId =
    (typeof body.id === "string" && body.id) ||
    (typeof body.messageId === "string" && body.messageId) ||
    (typeof body.inboxid === "string" && body.inboxid) ||
    null;

  return {
    externalMsgId,
    fromPhone,
    senderName,
    text: text.trim(),
    provider: "GATEWAY",
  };
}

/**
 * GET /api/v1/webhooks/whatsapp — Verifikasi Meta WhatsApp Business Cloud API
 */
export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();

  if (!expected) {
    return NextResponse.json(
      { success: false, error: "WHATSAPP_WEBHOOK_VERIFY_TOKEN belum dikonfigurasi." },
      { status: 503 }
    );
  }

  if (mode === "subscribe" && token && challenge && timingSafeMatch(expected, token)) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ success: false, error: "Verifikasi webhook ditolak." }, { status: 403 });
}

/**
 * POST /api/v1/webhooks/whatsapp — Menerima pesan WhatsApp masuk (Meta Cloud API atau Gateway)
 */
export async function POST(request: NextRequest) {
  const hasMetaConfig = Boolean(process.env.WHATSAPP_APP_SECRET?.trim());
  const hasGatewayConfig = Boolean(process.env.WHATSAPP_WEBHOOK_SECRET?.trim());

  if (!hasMetaConfig && !hasGatewayConfig) {
    return NextResponse.json(
      {
        success: false,
        error: "Webhook WhatsApp belum dikonfigurasi (set WHATSAPP_APP_SECRET atau WHATSAPP_WEBHOOK_SECRET).",
      },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  let parsedBody: Record<string, unknown>;
  try {
    parsedBody = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const metaSig = request.headers.get("x-hub-signature-256");
  const isMetaValid = hasMetaConfig && verifyMetaSignature(rawBody, metaSig);
  const isGatewayValid = hasGatewayConfig && verifyGatewaySecret(request, parsedBody);

  if (!isMetaValid && !isGatewayValid) {
    return NextResponse.json({ success: false, error: "Unauthorized webhook signature." }, { status: 401 });
  }

  try {
    const messages = isMetaValid
      ? parseMetaCloudPayload(parsedBody as MetaWebhookBody)
      : [parseGenericGatewayPayload(parsedBody)].filter(
          (item): item is InboundWhatsAppPayload => item !== null
        );

    const processed = [];
    for (const msg of messages) {
      const outcome = await ingestInboundWhatsAppMessage(msg);
      processed.push(outcome);
    }

    return NextResponse.json({
      success: true,
      processedCount: processed.length,
      results: processed,
    });
  } catch (error) {
    console.error("[webhooks/whatsapp] Gagal memproses pesan masuk:", error);
    return NextResponse.json({ success: true, warning: "logged_error" }, { status: 200 });
  }
}
