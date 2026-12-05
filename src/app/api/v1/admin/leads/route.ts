import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ADMIN_CACHE_TAGS } from "@/lib/admin-data";
import { getAdminSession } from "@/lib/admin-auth";
import { formatRupiah, normalizePhone } from "@/lib/phone";
import { computeWarrantyUntil } from "@/lib/service-receipt";
import {
  LeadActivityKind,
  LeadSource,
  LeadStatus,
  PaymentStatus,
  Prisma,
  ServiceMode,
} from "@prisma/client";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createManualLeadSchema = z.object({
  name: z.string().trim().min(2, "Nama pelanggan minimal 2 karakter").max(100),
  phone: z.string().trim().max(24).optional().nullable(),
  deviceType: z.string().trim().min(2, "Tipe HP wajib diisi").max(120),
  complaint: z.string().trim().min(3, "Keluhan / catatan minimal 3 karakter").max(1000),
  serviceId: z.string().trim().optional().nullable(),
  source: z.nativeEnum(LeadSource).default(LeadSource.WA_MANUAL),
  serviceMode: z.nativeEnum(ServiceMode).default(ServiceMode.REMOTE),
  status: z.nativeEnum(LeadStatus).default(LeadStatus.SCHEDULED),
  agreedPrice: z.number().int().nonnegative().optional().nullable(),
  paymentStatus: z.nativeEnum(PaymentStatus).default(PaymentStatus.UNPAID),
  paidAmount: z.number().int().nonnegative().optional().nullable(),
  paymentMethod: z.string().trim().max(60).optional().nullable(),
  warrantyDays: z.number().int().min(0).max(365).optional().nullable(),
  chatSessionId: z.string().trim().optional().nullable(),
  adminNote: z.string().trim().max(1000).optional().nullable(),
});

export async function GET(request: NextRequest) {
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

  try {
    const searchParams = request.nextUrl.searchParams;
    const statusParam = searchParams.get("status") as LeadStatus | null;
    const sourceParam = searchParams.get("source") as LeadSource | null;
    const overdue = searchParams.get("overdue") === "1";
    const q = searchParams.get("q")?.trim() || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const perPage = Math.min(100, Math.max(1, parseInt(searchParams.get("perPage") || "25", 10)));

    const whereClause: Prisma.LeadWhereInput = {};
    if (statusParam && Object.values(LeadStatus).includes(statusParam)) {
      whereClause.status = statusParam;
    }
    if (sourceParam && Object.values(LeadSource).includes(sourceParam)) {
      whereClause.source = sourceParam;
    }
    if (overdue) {
      whereClause.nextFollowUpAt = { lt: new Date() };
      whereClause.status = { notIn: [LeadStatus.DONE, LeadStatus.CANCELLED] };
    }
    if (q) {
      whereClause.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { deviceType: { contains: q, mode: "insensitive" } },
        { complaint: { contains: q, mode: "insensitive" } },
        { refCode: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, leads] = await Promise.all([
      prisma.lead.count({ where: whereClause }),
      prisma.lead.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
        include: {
          service: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: leads,
      meta: {
        page,
        perPage,
        total,
        totalPages: Math.max(1, Math.ceil(total / perPage)),
      },
    });
  } catch (error) {
    console.error("Error in GET /api/v1/admin/leads:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal mengambil daftar lead",
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

  const parsed = createManualLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Input tidak valid",
        },
      },
      { status: 422 }
    );
  }

  try {
    const data = parsed.data;
    const cleanPhone = data.phone ? normalizePhone(data.phone) : null;
    const serviceId = data.serviceId && data.serviceId.length > 0 ? data.serviceId : null;
    const chatSessionId =
      data.chatSessionId && data.chatSessionId.length > 0 ? data.chatSessionId : null;

    if (chatSessionId) {
      const existingLinked = await prisma.lead.findUnique({
        where: { chatSessionId },
        select: { id: true },
      });
      if (existingLinked) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "CHAT_ALREADY_LINKED",
              message: "Sesi Live Chat ini sudah tertaut ke Lead.",
              existingLeadId: existingLinked.id,
            },
          },
          { status: 409 }
        );
      }
    }

    const agreedPrice =
      typeof data.agreedPrice === "number" && data.agreedPrice > 0 ? data.agreedPrice : null;

    let paidAmount: number | null =
      data.paymentStatus === PaymentStatus.UNPAID
        ? null
        : typeof data.paidAmount === "number" && data.paidAmount > 0
          ? data.paidAmount
          : data.paymentStatus === PaymentStatus.PAID && agreedPrice
            ? agreedPrice
            : null;
    if (data.paymentStatus === PaymentStatus.UNPAID) {
      paidAmount = null;
    }

    const now = new Date();
    const completedAt = data.status === LeadStatus.DONE ? now : null;
    const warrantyDays =
      typeof data.warrantyDays === "number" && data.warrantyDays > 0 ? data.warrantyDays : null;
    const warrantyUntil =
      completedAt && warrantyDays ? computeWarrantyUntil(completedAt, warrantyDays) : null;

    const activitySummary = agreedPrice
      ? `Dicatat admin (${data.status}, deal ${formatRupiah(agreedPrice)})`
      : `Dicatat admin (${data.status})`;

    const lead = await prisma.lead.create({
      data: {
        name: data.name,
        phone: cleanPhone || null,
        deviceType: data.deviceType,
        complaint: data.complaint,
        serviceId,
        source: data.source,
        serviceMode: data.serviceMode,
        status: data.status,
        agreedPrice,
        paymentStatus: data.paymentStatus,
        paidAmount,
        paymentMethod: data.paymentStatus === PaymentStatus.UNPAID ? null : data.paymentMethod || null,
        warrantyDays,
        warrantyUntil,
        completedAt,
        chatSessionId,
        adminNote: data.adminNote || null,
        contactedAt:
          data.status !== LeadStatus.NEW && data.status !== LeadStatus.INQUIRY ? now : null,
        activities: {
          create: {
            kind: agreedPrice ? LeadActivityKind.PRICE : LeadActivityKind.STATUS,
            message: activitySummary,
          },
        },
      },
      include: {
        service: { select: { id: true, name: true, slug: true } },
      },
    });

    revalidateTag(ADMIN_CACHE_TAGS.leads);
    revalidateTag(ADMIN_CACHE_TAGS.dashboard);

    return NextResponse.json({ success: true, data: lead }, { status: 201 });
  } catch (error) {
    console.error("Error in POST /api/v1/admin/leads:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Gagal menyimpan data order",
        },
      },
      { status: 500 }
    );
  }
}
