import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { adminReplySchema, adminUpdateStatusSchema } from "@/lib/chat-session";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const admin = await getAdminSession();
  if (!admin?.user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." },
      },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  try {
    const chatSession = await prisma.chatSession.findUnique({
      where: { id },
      include: {
        lead: {
          select: {
            id: true,
            name: true,
            phone: true,
            deviceType: true,
            complaint: true,
            status: true,
            serviceId: true,
            service: { select: { id: true, name: true } },
            serviceMode: true,
            agreedPrice: true,
            paymentStatus: true,
            paidAmount: true,
            paymentMethod: true,
            warrantyDays: true,
            warrantyUntil: true,
            completedAt: true,
            createdAt: true,
            refCode: true,
            adminNote: true,
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            sender: true,
            text: true,
            createdAt: true,
          },
        },
      },
    });

    if (!chatSession) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Sesi chat tidak ditemukan." },
        },
        { status: 404 }
      );
    }

    if (chatSession.unreadByAdmin > 0) {
      await prisma.chatSession.update({
        where: { id: chatSession.id },
        data: { unreadByAdmin: 0 },
      });
    }

    const repeatPhone = chatSession.lead?.phone || chatSession.customerPhone;
    const previousLeadsCount = repeatPhone
      ? await prisma.lead.count({
          where: {
            phone: repeatPhone,
            ...(chatSession.lead?.id ? { id: { not: chatSession.lead.id } } : {}),
          },
        })
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        id: chatSession.id,
        shortCode: chatSession.shortCode,
        customerName: chatSession.customerName,
        customerPhone: chatSession.customerPhone,
        pagePath: chatSession.pagePath,
        status: chatSession.status,
        unreadByAdmin: 0,
        lastMessageAt: chatSession.lastMessageAt.toISOString(),
        previousLeadsCount,
        linkedLead: chatSession.lead
          ? {
              id: chatSession.lead.id,
              name: chatSession.lead.name,
              phone: chatSession.lead.phone,
              deviceType: chatSession.lead.deviceType,
              complaint: chatSession.lead.complaint,
              status: chatSession.lead.status,
              serviceId: chatSession.lead.serviceId,
              serviceName: chatSession.lead.service?.name || "Konsultasi Umum",
              serviceMode: chatSession.lead.serviceMode,
              agreedPrice: chatSession.lead.agreedPrice,
              paymentStatus: chatSession.lead.paymentStatus,
              paidAmount: chatSession.lead.paidAmount,
              paymentMethod: chatSession.lead.paymentMethod,
              warrantyDays: chatSession.lead.warrantyDays,
              warrantyUntil: chatSession.lead.warrantyUntil
                ? chatSession.lead.warrantyUntil.toISOString()
                : null,
              completedAt: chatSession.lead.completedAt
                ? chatSession.lead.completedAt.toISOString()
                : null,
              createdAt: chatSession.lead.createdAt.toISOString(),
              refCode: chatSession.lead.refCode,
              adminNote: chatSession.lead.adminNote,
            }
          : null,
        messages: chatSession.messages.map((m) => ({
          id: m.id,
          sender: m.sender,
          text: m.text,
          createdAt: m.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    console.error("Gagal memuat detail Live Chat admin:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal memuat percakapan." },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const admin = await getAdminSession();
  if (!admin?.user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." },
      },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Format request tidak valid." },
      },
      { status: 422 }
    );
  }

  const parsed = adminReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Balasan tidak valid.",
        },
      },
      { status: 422 }
    );
  }

  try {
    const existing = await prisma.chatSession.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Sesi chat tidak ditemukan." },
        },
        { status: 404 }
      );
    }

    const now = new Date();
    const [message] = await prisma.$transaction([
      prisma.chatMessage.create({
        data: {
          sessionId: id,
          sender: "CS",
          text: parsed.data.text,
        },
        select: {
          id: true,
          sender: true,
          text: true,
          createdAt: true,
        },
      }),
      prisma.chatSession.update({
        where: { id },
        data: {
          status: "OPEN",
          unreadByAdmin: 0,
          adminTypingUntil: null,
          waitingAdminSince: null,
          escalationCount: 0,
          lastEscalatedAt: null,
          waFallbackSentAt: null,
          lastMessageAt: now,
        },
      }),
    ]);

    return NextResponse.json(
      {
        success: true,
        data: {
          id: message.id,
          sender: message.sender,
          text: message.text,
          createdAt: message.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Gagal mengirim balasan CS admin:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal mengirim balasan." },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const admin = await getAdminSession();
  if (!admin?.user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." },
      },
      { status: 401 }
    );
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Format request tidak valid." },
      },
      { status: 422 }
    );
  }

  const parsed = adminUpdateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Status tidak valid." },
      },
      { status: 422 }
    );
  }

  try {
    const existing = await prisma.chatSession.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Sesi chat tidak ditemukan." },
        },
        { status: 404 }
      );
    }

    const nextStatus = parsed.data.status;
    const now = new Date();

    if (nextStatus === "CLOSED" && existing.status !== "CLOSED") {
      await prisma.$transaction([
        prisma.chatSession.update({
          where: { id },
          data: {
            status: "CLOSED",
            unreadByAdmin: 0,
            waitingAdminSince: null,
            escalationCount: 0,
            lastEscalatedAt: null,
            waFallbackSentAt: null,
            lastMessageAt: now,
          },
        }),
        prisma.chatMessage.create({
          data: {
            sessionId: id,
            sender: "SYSTEM",
            text: "Sesi Live Chat telah ditutup oleh CS. Anda dapat kembali bertanya ke Asisten FAQ atau mulai sesi baru kapan saja.",
          },
        }),
      ]);
    } else {
      await prisma.chatSession.update({
        where: { id },
        data: { status: nextStatus, unreadByAdmin: 0 },
      });
    }

    return NextResponse.json({
      success: true,
      data: { id, status: nextStatus },
    });
  } catch (error) {
    console.error("Gagal mengubah status sesi Live Chat:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal memperbarui status sesi." },
      },
      { status: 500 }
    );
  }
}
