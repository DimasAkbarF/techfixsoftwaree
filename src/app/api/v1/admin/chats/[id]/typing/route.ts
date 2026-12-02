import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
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
    const typingUntil = new Date(Date.now() + 6000);
    await prisma.chatSession.updateMany({
      where: { id, status: "OPEN" },
      data: { adminTypingUntil: typingUntil },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal memperbarui status mengetik admin:", error);
    return NextResponse.json(
      { success: false, error: { code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
