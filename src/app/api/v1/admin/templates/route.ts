import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { TemplateChannel } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";
import { CS_TEMPLATES } from "@/lib/cs-templates";
import { DEFAULT_WA_TEMPLATES, getAllStoredQuickTemplates } from "@/lib/quick-templates";

export const dynamic = "force-dynamic";

const createTemplateSchema = z.object({
  channel: z.nativeEnum(TemplateChannel),
  command: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Command minimal 2 karakter")
    .max(32, "Command maksimal 32 karakter")
    .regex(/^[a-z0-9_]+$/, "Command hanya boleh huruf kecil, angka, dan garis bawah (_)"),
  label: z.string().trim().min(2, "Label minimal 2 karakter").max(60),
  description: z.string().trim().max(160).optional().nullable(),
  text: z.string().trim().min(5, "Isi pesan minimal 5 karakter").max(1200),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

function invalidateTemplates() {
  revalidateTag(ADMIN_CACHE_TAGS.templates);
  revalidatePath("/admin/settings");
  revalidatePath("/admin/chats");
  revalidatePath("/admin/leads");
}

export async function GET() {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  const items = await getAllStoredQuickTemplates();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 422 }
    );
  }

  // Seed 1-klik template bawaan (Live Chat + WhatsApp) tanpa menimpa command yang sudah ada
  if (body.action === "SEED_DEFAULTS") {
    try {
      const defaults = [
        ...CS_TEMPLATES.map((tpl, idx) => ({
          channel: TemplateChannel.LIVE_CHAT,
          command: tpl.command,
          label: tpl.label,
          description: tpl.description,
          text: tpl.text,
          sortOrder: idx,
          isActive: true,
        })),
        ...DEFAULT_WA_TEMPLATES.map((tpl, idx) => ({
          channel: TemplateChannel.WHATSAPP,
          command: tpl.command,
          label: tpl.label,
          description: tpl.description,
          text: tpl.text,
          sortOrder: idx,
          isActive: true,
        })),
      ];

      await prisma.quickTemplate.createMany({
        data: defaults,
        skipDuplicates: true,
      });

      invalidateTemplates();
      const items = await getAllStoredQuickTemplates();
      return NextResponse.json({ success: true, data: items }, { status: 201 });
    } catch (error) {
      console.error("[admin/templates] Gagal seed default templates:", error);
      return NextResponse.json(
        { success: false, error: { code: "INTERNAL_ERROR", message: "Gagal memuat template bawaan." } },
        { status: 500 }
      );
    }
  }

  const parsed = createTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Input template tidak valid.",
        },
      },
      { status: 422 }
    );
  }

  try {
    const exists = await prisma.quickTemplate.findUnique({
      where: { command: parsed.data.command },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DUPLICATE_COMMAND",
            message: `Shortcut "/${parsed.data.command}" sudah digunakan. Pilih nama lain.`,
          },
        },
        { status: 409 }
      );
    }

    const created = await prisma.quickTemplate.create({
      data: {
        channel: parsed.data.channel,
        command: parsed.data.command,
        label: parsed.data.label,
        description: parsed.data.description || null,
        text: parsed.data.text,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });

    invalidateTemplates();
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    console.error("[admin/templates] Gagal membuat template:", error);
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Gagal menyimpan template." } },
      { status: 500 }
    );
  }
}
