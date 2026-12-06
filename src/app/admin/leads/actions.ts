"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { LeadStatus, PaymentStatus, Prisma, ServiceMode } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import { formatRupiah, normalizePhone } from "@/lib/phone";
import {
  computeWarrantyUntil,
  formatShortIdDate,
  PAYMENT_STATUS_META,
} from "@/lib/service-receipt";
import {
  ADMIN_CACHE_TAGS,
  getAdminLeadsPage,
  getCachedAdminLeads,
  type AdminLeadsQueryOptions,
} from "@/lib/admin-data";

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

export async function getAdminLeads(status?: string) {
  await requireAdminSession();
  return getCachedAdminLeads(status);
}

export async function getAdminLeadsPaginated(options: AdminLeadsQueryOptions) {
  await requireAdminSession();
  return getAdminLeadsPage(options);
}

export interface LeadOpsExtras {
  nextFollowUpAt?: string | null;
  agreedPrice?: number | null;
  serviceMode?: ServiceMode;
  paymentStatus?: PaymentStatus;
  paidAmount?: number | null;
  paymentMethod?: string | null;
  warrantyDays?: number | null;
}

export interface LeadCoreDetailsInput {
  name: string;
  phone: string | null;
  deviceType: string;
  complaint: string;
  serviceId: string | null;
}

export async function updateLeadDetails(id: string, input: LeadCoreDetailsInput) {
  await requireAdminSession();

  const name = input.name.trim();
  const deviceType = input.deviceType.trim();
  const complaint = input.complaint.trim();
  if (name.length < 2 || deviceType.length < 2 || complaint.length < 2) {
    return {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Nama, tipe perangkat, dan keluhan minimal 2 karakter.",
      },
    };
  }

  const existingLead = await prisma.lead.findUnique({ where: { id } });
  if (!existingLead) {
    return {
      success: false,
      error: { code: "NOT_FOUND", message: "Data lead tidak ditemukan" },
    };
  }

  const cleanPhone = input.phone?.trim() ? normalizePhone(input.phone.trim()) : null;
  const cleanServiceId = input.serviceId?.trim() ? input.serviceId.trim() : null;

  let serviceNameLabel: string | null = null;
  if (cleanServiceId) {
    const svc = await prisma.service.findUnique({
      where: { id: cleanServiceId },
      select: { id: true, name: true },
    });
    if (!svc) {
      return {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Layanan tidak ditemukan" },
      };
    }
    serviceNameLabel = svc.name;
  }

  const changes: string[] = [];
  if (name !== existingLead.name) changes.push(`Nama → ${name}`);
  if (cleanPhone !== existingLead.phone) changes.push(`WA → ${cleanPhone || "kosong"}`);
  if (deviceType !== existingLead.deviceType) changes.push(`Perangkat → ${deviceType}`);
  if (cleanServiceId !== existingLead.serviceId) {
    changes.push(`Layanan → ${serviceNameLabel || "Konsultasi Umum"}`);
  }
  if (complaint !== existingLead.complaint) changes.push("Keluhan diperbarui");

  try {
    await prisma.$transaction([
      prisma.lead.update({
        where: { id },
        data: {
          name,
          phone: cleanPhone || null,
          deviceType,
          complaint,
          serviceId: cleanServiceId,
        },
      }),
      ...(changes.length > 0
        ? [
            prisma.leadActivity.create({
              data: {
                leadId: id,
                kind: "DETAILS",
                message: changes.join(" · "),
              },
            }),
          ]
        : []),
    ]);

    const updated = await prisma.lead.findUnique({
      where: { id },
      include: leadInclude,
    });

    revalidatePath("/admin/leads");
    revalidatePath("/admin");
    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);

    return { success: true, data: updated };
  } catch (err) {
    console.error("Error updating lead details:", err);
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Gagal memperbarui data pelanggan." },
    };
  }
}

export async function updateLeadStatusAndNote(
  id: string,
  newStatus?: LeadStatus,
  adminNote?: string | null,
  extras?: LeadOpsExtras
) {
  await requireAdminSession();

  if (
    newStatus === undefined &&
    adminNote === undefined &&
    (!extras || Object.values(extras).every((v) => v === undefined))
  ) {
    return {
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Tidak ada perubahan yang dikirim" },
    };
  }

  const existingLead = await prisma.lead.findUnique({
    where: { id },
  });

  if (!existingLead) {
    return {
      success: false,
      error: { code: "NOT_FOUND", message: "Data lead tidak ditemukan" },
    };
  }

  const updateData: Prisma.LeadUncheckedUpdateInput = {};
  const activities: Prisma.LeadActivityCreateManyInput[] = [];

  const effectiveCompletedAt =
    newStatus === LeadStatus.DONE && !existingLead.completedAt
      ? new Date()
      : existingLead.completedAt;

  if (newStatus && newStatus !== existingLead.status) {
    updateData.status = newStatus;

    if (
      (newStatus === LeadStatus.CONTACTED ||
        newStatus === LeadStatus.ANALYSING ||
        newStatus === LeadStatus.NEGOTIATING) &&
      !existingLead.contactedAt
    ) {
      updateData.contactedAt = new Date();
    }

    if (newStatus === LeadStatus.DONE && !existingLead.completedAt) {
      updateData.completedAt = effectiveCompletedAt;
    }

    activities.push({
      leadId: id,
      kind: "STATUS",
      message: `Status: ${existingLead.status} → ${newStatus}`,
    });
  }

  if (adminNote !== undefined) {
    updateData.adminNote = adminNote;
    if (adminNote && adminNote !== existingLead.adminNote) {
      activities.push({ leadId: id, kind: "NOTE", message: adminNote });
    }
  }

  if (extras?.nextFollowUpAt !== undefined) {
    const next = extras.nextFollowUpAt ? new Date(extras.nextFollowUpAt) : null;
    updateData.nextFollowUpAt = next;
    activities.push({
      leadId: id,
      kind: "FOLLOW_UP",
      message: next ? `Follow-up dijadwalkan ${formatFollowUp(next)}` : "Jadwal follow-up dihapus",
    });
  }

  const effectivePrice =
    extras?.agreedPrice !== undefined ? extras.agreedPrice : existingLead.agreedPrice;

  if (extras?.agreedPrice !== undefined && extras.agreedPrice !== existingLead.agreedPrice) {
    updateData.agreedPrice = extras.agreedPrice;
    activities.push({
      leadId: id,
      kind: "PRICE",
      message:
        extras.agreedPrice === null
          ? "Harga kesepakatan dihapus"
          : `Harga kesepakatan: ${formatRupiah(extras.agreedPrice)}`,
    });
  }

  if (extras?.serviceMode !== undefined && extras.serviceMode !== existingLead.serviceMode) {
    updateData.serviceMode = extras.serviceMode;
    activities.push({
      leadId: id,
      kind: "DETAILS",
      message: `Mode pengerjaan: ${extras.serviceMode}`,
    });
  }

  if (
    extras?.paymentStatus !== undefined ||
    extras?.paidAmount !== undefined ||
    extras?.paymentMethod !== undefined
  ) {
    const nextPayStatus = extras.paymentStatus ?? existingLead.paymentStatus;
    updateData.paymentStatus = nextPayStatus;

    let nextPaidAmount =
      extras.paidAmount !== undefined ? extras.paidAmount : existingLead.paidAmount;
    let nextMethod =
      extras.paymentMethod !== undefined ? extras.paymentMethod : existingLead.paymentMethod;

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

  if (extras?.warrantyDays !== undefined) {
    const normalizedDays =
      extras.warrantyDays && extras.warrantyDays > 0 ? extras.warrantyDays : null;
    updateData.warrantyDays = normalizedDays;
    const nextUntil = normalizedDays
      ? computeWarrantyUntil(effectiveCompletedAt ?? new Date(), normalizedDays)
      : null;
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
    newStatus === LeadStatus.DONE &&
    !existingLead.warrantyUntil &&
    existingLead.warrantyDays &&
    existingLead.warrantyDays > 0
  ) {
    updateData.warrantyUntil = computeWarrantyUntil(
      effectiveCompletedAt ?? new Date(),
      existingLead.warrantyDays
    );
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

    revalidatePath("/admin/leads");
    revalidatePath("/admin");
    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);

    return { success: true, data: updated };
  } catch (err: unknown) {
    console.error("Error updating lead status:", err);
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Gagal memperbarui lead" },
    };
  }
}

export async function deleteLead(id: string) {
  await requireAdminSession();

  try {
    await prisma.lead.delete({ where: { id } });
    revalidatePath("/admin/leads");
    revalidatePath("/admin");
    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);
    return { success: true };
  } catch (error) {
    console.error("Error deleting lead:", error);
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Gagal menghapus lead" },
    };
  }
}
