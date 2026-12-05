import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { LeadActivityKind, LeadStatus } from "@prisma/client";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin-auth";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";
import { prisma } from "@/lib/prisma";

const bulkLeadSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Pilih minimal 1 lead").max(50, "Maksimal 50 lead sekali aksi"),
  action: z.enum(["UPDATE_STATUS", "DELETE"]),
  status: z.nativeEnum(LeadStatus).optional(),
});

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_JSON", message: "Format payload tidak valid." } },
      { status: 400 }
    );
  }

  const parsed = bulkLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Data aksi massal tidak valid.",
        },
      },
      { status: 400 }
    );
  }

  const uniqueIds = Array.from(new Set(parsed.data.ids));
  const { action, status } = parsed.data;

  if (action === "DELETE") {
    const result = await prisma.lead.deleteMany({
      where: { id: { in: uniqueIds } },
    });

    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);
    revalidatePath("/admin/leads");
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      data: { action: "DELETE", affected: result.count },
    });
  }

  if (!status) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Status tujuan wajib dipilih." },
      },
      { status: 400 }
    );
  }

  const existing = await prisma.lead.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      status: true,
      contactedAt: true,
      completedAt: true,
    },
  });

  if (existing.length === 0) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Lead yang dipilih tidak ditemukan." } },
      { status: 404 }
    );
  }

  const now = new Date();
  const changed = existing.filter((lead) => lead.status !== status);

  if (changed.length > 0) {
    await prisma.$transaction([
      ...changed.map((lead) =>
        prisma.lead.update({
          where: { id: lead.id },
          data: {
            status,
            ...(status === LeadStatus.CONTACTED && !lead.contactedAt
              ? { contactedAt: now }
              : {}),
            ...(status === LeadStatus.DONE && !lead.completedAt
              ? { completedAt: now }
              : {}),
          },
        })
      ),
      prisma.leadActivity.createMany({
        data: changed.map((lead) => ({
          leadId: lead.id,
          kind: LeadActivityKind.STATUS,
          message: `Status diubah massal: ${lead.status} → ${status}`,
        })),
      }),
    ]);
  }

  revalidateTag(ADMIN_CACHE_TAGS.leads);
  revalidateTag(ADMIN_CACHE_TAGS.dashboard);
  revalidatePath("/admin/leads");
  revalidatePath("/admin");

  return NextResponse.json({
    success: true,
    data: { action: "UPDATE_STATUS", status, affected: changed.length },
  });
}
