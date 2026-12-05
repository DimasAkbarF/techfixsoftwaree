import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "Sesi admin tidak valid." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawQuery = (searchParams.get("q") || "").trim().slice(0, 80);

  if (rawQuery.length < 2) {
    return NextResponse.json({
      success: true,
      data: { leads: [], chats: [], services: [], articles: [] },
    });
  }

  const cleanCode = rawQuery.replace(/^#/, "");

  try {
    const [leads, chats, services, articles] = await Promise.all([
      prisma.lead.findMany({
        where: {
          OR: [
            { name: { contains: rawQuery, mode: "insensitive" } },
            { phone: { contains: rawQuery, mode: "insensitive" } },
            { deviceType: { contains: rawQuery, mode: "insensitive" } },
            { refCode: { contains: cleanCode, mode: "insensitive" } },
            { id: { endsWith: cleanCode, mode: "insensitive" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        take: 6,
        select: {
          id: true,
          name: true,
          phone: true,
          deviceType: true,
          status: true,
          refCode: true,
        },
      }),
      prisma.chatSession.findMany({
        where: {
          OR: [
            { customerName: { contains: rawQuery, mode: "insensitive" } },
            { customerPhone: { contains: rawQuery, mode: "insensitive" } },
            { shortCode: { contains: cleanCode, mode: "insensitive" } },
          ],
        },
        orderBy: { lastMessageAt: "desc" },
        take: 4,
        select: {
          id: true,
          shortCode: true,
          customerName: true,
          customerPhone: true,
          status: true,
        },
      }),
      prisma.service.findMany({
        where: {
          OR: [
            { name: { contains: rawQuery, mode: "insensitive" } },
            { slug: { contains: rawQuery, mode: "insensitive" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        take: 3,
        select: {
          id: true,
          name: true,
          slug: true,
          isPublished: true,
        },
      }),
      prisma.article.findMany({
        where: {
          OR: [
            { title: { contains: rawQuery, mode: "insensitive" } },
            { slug: { contains: rawQuery, mode: "insensitive" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        take: 3,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: { leads, chats, services, articles },
    });
  } catch (error) {
    console.error("[admin-search] gagal menjalankan pencarian:", error);
    return NextResponse.json(
      { success: false, error: { code: "SEARCH_ERROR", message: "Gagal mencari data." } },
      { status: 500 }
    );
  }
}
