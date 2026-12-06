import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-auth";
import { z } from "zod";
import { LeadStatus, PaymentStatus, Prisma, ServiceMode } from "@prisma/client";
import { formatRupiah, normalizePhone } from "@/lib/phone";
import { computeWarrantyUntil, formatShortIdDate, PAYMENT_STATUS_META } from "@/lib/service-receipt";

export const dynamic = "force-dynamic";

const patchLeadSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100).optional(),
  phone: z.string().trim().max(24).optional().nullable(),
  deviceType: z.string().trim().min(2, "Tipe perangkat minimal 2 karakter").max(120).optional(),
  complaint: z.string().trim().min(2, "Keluhan minimal 2 karakter").max(1000).optional(),
  serviceId: z.string().trim().optional().nullable(),
  serviceMode: z.nativeEnum(ServiceMode).optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  adminNote: z.string().max(1500).optional().nullable(),
  nextFollowUpAt: z.string().datetime().optional().nullable(),
  agreedPrice: z.number().int().nonnegative().optional().nullable(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  paidAmount: z.number().int().nonnegative().optional().nullable(),
  paymentMethod: z.string().trim().max(60).optional().nullable(),
  warrantyDays: z.number().int().min(0).max(365).optional().nullable(),
  warrantyUntil: z.string().datetime().optional().nullable(),
});

const leadInclude = {
  service: { select: { id: true, name: true, slug: true } },
  activities: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.LeadInclude;

function formatFollowUp(date: Date) {
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !session.user) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi admin tidak ada atau kedaluwarsa",
        },
      },
      { status: 401 }
    );
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Format request body tidak valid JSON",
        },
      },
      { status: 422 }
    );
  }

  const validation = patchLeadSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: validation.error.issues[0]?.message || "Input tidak valid",
        },
      },
      { status: 422 }
    );
  }

  const data = validation.data;
  const hasAnyField = Object.values(data).some((v) => v !== undefined);
  if (!hasAnyField) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Minimal satu field harus dikirim",
        },
      },
      { status: 422 }
    );
  }

  const existingLead = await prisma.lead.findUnique({
    where: { id },
  });

  if (!existingLead) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Data lead tidak ditemukan",
        },
      },
      { status: 404 }
    );
  }

  const updateData: Prisma.LeadUncheckedUpdateInput = {};
  const activities: Prisma.LeadActivityCreateManyInput[] = [];
  const detailChanges: string[] = [];

  if (data.name !== undefined && data.name !== existingLead.name) {
    updateData.name = data.name;
    detailChanges.push(`Nama → ${data.name}`);
  }

  if (data.phone !== undefined) {
    const cleanPhone = data.phone ? normalizePhone(data.phone) : null;
    if (cleanPhone !== existingLead.phone) {
      updateData.phone = cleanPhone || null;
      detailChanges.push(`WA → ${cleanPhone || "kosong"}`);
    }
  }

  if (data.deviceType !== undefined && data.deviceType !== existingLead.deviceType) {
    updateData.deviceType = data.deviceType;
    detailChanges.push(`Perangkat → ${data.deviceType}`);
  }

  if (data.complaint !== undefined && data.complaint !== existingLead.complaint) {
    updateData.complaint = data.complaint;
    detailChanges.push("Keluhan diperbarui");
  }

  if (data.serviceId !== undefined) {
    const cleanServiceId = data.serviceId && data.serviceId.length > 0 ? data.serviceId : null;
    if (cleanServiceId) {
      const exists = await prisma.service.findUnique({
        where: { id: cleanServiceId },
        select: { id: true, name: true },
      });
      if (!exists) {
        return NextResponse.json(
          {
            success: false,
            error: { code: "VALIDATION_ERROR", message: "Layanan tidak ditemukan" },
          },
          { status: 422 }
        );
      }
      if (cleanServiceId !== existingLead.serviceId) {
        updateData.serviceId = cleanServiceId;
        detailChanges.push(`Layanan → ${exists.name}`);
      }
    } else if (existingLead.serviceId !== null) {
      updateData.serviceId = null;
      detailChanges.push("Layanan → Konsultasi Umum");
    }
  }

  if (data.serviceMode !== undefined && data.serviceMode !== existingLead.serviceMode) {
    updateData.serviceMode = data.serviceMode;
    detailChanges.push(`Mode → ${data.serviceMode}`);
  }

  if (detailChanges.length > 0) {
    activities.push({
      leadId: id,
      kind: "DETAILS",
      message: detailChanges.join(" · "),
    });
  }

  const effectiveCompletedAt =
    data.status === LeadStatus.DONE && !existingLead.completedAt
      ? new Date()
      : existingLead.completedAt;

  if (data.status !== undefined) {
    updateData.status = data.status;

    if (
      (data.status === LeadStatus.CONTACTED ||
        data.status === LeadStatus.ANALYSING ||
        data.status === LeadStatus.NEGOTIATING) &&
      !existingLead.contactedAt
    ) {
      updateData.contactedAt = new Date();
    }

    if (data.status === LeadStatus.DONE && !existingLead.completedAt) {
      updateData.completedAt = effectiveCompletedAt;
    }

    if (data.status !== existingLead.status) {
      activities.push({
        leadId: id,
        kind: "STATUS",
        message: `Status: ${existingLead.status} → ${data.status}`,
      });
    }
  }

  if (data.adminNote !== undefined) {
    updateData.adminNote = data.adminNote;
    if (data.adminNote && data.adminNote !== existingLead.adminNote) {
      activities.push({
        leadId: id,
        kind: "NOTE",
        message: data.adminNote,
      });
    }
  }

  if (data.nextFollowUpAt !== undefined) {
    const next = data.nextFollowUpAt ? new Date(data.nextFollowUpAt) : null;
    updateData.nextFollowUpAt = next;
    activities.push({
      leadId: id,
      kind: "FOLLOW_UP",
      message: next ? `Follow-up dijadwalkan ${formatFollowUp(next)}` : "Jadwal follow-up dihapus",
    });
  }

  const effectivePrice =
    data.agreedPrice !== undefined ? data.agreedPrice : existingLead.agreedPrice;

  if (data.agreedPrice !== undefined && data.agreedPrice !== existingLead.agreedPrice) {
    updateData.agreedPrice = data.agreedPrice;
    activities.push({
      leadId: id,
      kind: "PRICE",
      message:
        data.agreedPrice === null
          ? "Harga kesepakatan dihapus"
          : `Harga kesepakatan: ${formatRupiah(data.agreedPrice)}`,
    });
  }

  const paymentChanged =
    data.paymentStatus !== undefined ||
    data.paidAmount !== undefined ||
    data.paymentMethod !== undefined;

  if (paymentChanged) {
    const nextPayStatus = data.paymentStatus ?? existingLead.paymentStatus;
    updateData.paymentStatus = nextPayStatus;

    let nextPaidAmount =
      data.paidAmount !== undefined ? data.paidAmount : existingLead.paidAmount;
    let nextMethod =
      data.paymentMethod !== undefined ? data.paymentMethod : existingLead.paymentMethod;

    if (nextPayStatus === PaymentStatus.UNPAID) {
      nextPaidAmount = null;
      nextMethod = null;
    } else if (
      nextPayStatus === PaymentStatus.PAID &&
      (nextPaidAmount === null || nextPaidAmount === undefined) &&
      effectivePrice
    ) {
      nextPaidAmount = effectivePrice;
    }

    updateData.paidAmount = nextPaidAmount;
    updateData.paymentMethod = nextMethod || null;

    const payLabel = PAYMENT_STATUS_META[nextPayStatus]?.label || nextPayStatus;
    const paySummary = [
      `Pembayaran: ${payLabel}`,
      nextPaidAmount ? formatRupiah(nextPaidAmount) : null,
      nextMethod ? `via ${nextMethod}` : null,
    ]
      .filter(Boolean)
      .join(" ");

    activities.push({
      leadId: id,
      kind: "PAYMENT",
      message: paySummary,
    });
  }

  const nextWarrantyDays =
    data.warrantyDays !== undefined ? data.warrantyDays : existingLead.warrantyDays;

  if (data.warrantyDays !== undefined || data.warrantyUntil !== undefined) {
    const normalizedDays = nextWarrantyDays && nextWarrantyDays > 0 ? nextWarrantyDays : null;
    updateData.warrantyDays = normalizedDays;

    let nextUntil: Date | null = null;
    if (data.warrantyUntil !== undefined) {
      nextUntil = data.warrantyUntil ? new Date(data.warrantyUntil) : null;
    } else if (normalizedDays) {
      const base = effectiveCompletedAt ?? new Date();
      nextUntil = computeWarrantyUntil(base, normalizedDays);
    }

    updateData.warrantyUntil = nextUntil;
    activities.push({
      leadId: id,
      kind: "WARRANTY",
      message: normalizedDays
        ? `Garansi software: ${normalizedDays} hari${
            nextUntil ? ` (s/d ${formatShortIdDate(nextUntil)})` : ""
          }`
        : "Garansi software dihapus",
    });
  } else if (
    data.status === LeadStatus.DONE &&
    !existingLead.warrantyUntil &&
    existingLead.warrantyDays &&
    existingLead.warrantyDays > 0
  ) {
    const base = effectiveCompletedAt ?? new Date();
    updateData.warrantyUntil = computeWarrantyUntil(base, existingLead.warrantyDays);
  }

  try {
    await prisma.$transaction([
      prisma.lead.update({ where: { id }, data: updateData }),
      ...(activities.length > 0
        ? [prisma.leadActivity.createMany({ data: activities })]
        : []),
    ]);

    const updated = await prisma.lead.findUnique({
      where: { id },
      include: leadInclude,
    });

    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    console.error("Error updating lead:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal memperbarui lead",
        },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !session.user) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi admin tidak ada atau kedaluwarsa",
        },
      },
      { status: 401 }
    );
  }

  const { id } = await params;

  try {
    await prisma.lead.delete({ where: { id } });
    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);
    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("Error deleting lead:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Data lead tidak ditemukan" },
      },
      { status: 404 }
    );
  }
}
