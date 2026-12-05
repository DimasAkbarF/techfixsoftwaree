import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createRateLimiter, getClientIp } from "@/lib/rate-limit";
import { captureWaClickLead, isBotUserAgent } from "@/lib/lead-capture";

export const dynamic = "force-dynamic";

const checkWaClickRateLimit = createRateLimiter({
  windowMs: 10 * 60_000,
  max: 15,
  prefix: "tfs_rl:wa_click",
});

const waClickSchema = z.object({
  refCode: z
    .string()
    .trim()
    .regex(/^WA-[A-Z0-9]{4,6}$/i)
    .optional()
    .nullable(),
  visitorId: z.string().trim().max(64).optional().nullable(),
  source: z.enum(["DIAGNOSA_WA", "BOT_WA", "WA_CLICK"]).default("WA_CLICK"),
  pagePath: z.string().trim().max(180).optional().nullable(),
  deviceType: z.string().trim().max(120).optional().nullable(),
  serviceSlug: z.string().trim().max(120).optional().nullable(),
  serviceMode: z.enum(["REMOTE", "OFFLINE"]).optional().nullable(),
  complaint: z.string().trim().max(900).optional().nullable(),
  utmSource: z.string().trim().max(80).optional().nullable(),
  utmMedium: z.string().trim().max(80).optional().nullable(),
  utmCampaign: z.string().trim().max(120).optional().nullable(),
});

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent");
  if (isBotUserAgent(userAgent)) {
    return NextResponse.json({ success: true, skipped: "bot" }, { status: 202 });
  }

  const ip = getClientIp(request.headers);
  const limit = await checkWaClickRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan." } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    // navigator.sendBeacon dapat mengirim text/plain atau application/json
    const rawText = await request.text();
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_JSON", message: "Payload tidak valid." } },
      { status: 400 }
    );
  }

  const parsed = waClickSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Data tidak valid.",
        },
      },
      { status: 422 }
    );
  }

  try {
    const result = await captureWaClickLead(parsed.data);
    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (error) {
    console.error("[wa-click] Gagal mencatat klik WA otomatis:", error);
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Gagal mencatat klik WA." } },
      { status: 500 }
    );
  }
}
