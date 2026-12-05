import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { TemplateChannel } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

const patchTemplateSchema = z.object({
  channel: z.nativeEnum(TemplateChannel).optional(),
  command: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Command minimal 2 karakter")
    .max(32)
    .regex(/^[a-z0-9_]+$/, "Command hanya boleh huruf kecil, angka, dan garis bawah (_)")
    .optional(),
  label: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(160).optional().nullable(),
  text: z.string().trim().min(5).max(1200).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

function invalidateTemplates() {
  revalidateTag(ADMIN_CACHE_TAGS.templates);
  revalidatePath("/admin/settings");
  revalidatePath("/admin/chats");
  revalidatePath("/admin/leads");
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: "Format JSON tidak valid." } },
      { status: 422 }
    );
  }

  const parsed = patchTemplateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Input tidak valid.",
        },
      },
      { status: 422 }
    );
  }

  try {
    const existing = await prisma.quickTemplate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Template tidak ditemukan." } },
        { status: 404 }
      );
    }

    if (parsed.data.command && parsed.data.command !== existing.command) {
      const clash = await prisma.quickTemplate.findUnique({
        where: { command: parsed.data.command },
        select: { id: true },
      });
      if (clash) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "DUPLICATE_COMMAND",
              message: `Shortcut "/${parsed.data.command}" sudah digunakan.`,
            },
          },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.quickTemplate.update({
      where: { id },
      data: parsed.data,
    });

    invalidateTemplates();
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[admin/templates] Gagal update template:", error);
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR", message: "Gagal memperbarui template." } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  const { id } = await params;

  try {
    await prisma.quickTemplate.delete({ where: { id } });
    invalidateTemplates();
    return NextResponse.json({ success: true, data: { id } });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Template tidak ditemukan." } },
      { status: 404 }
    );
  }
}
