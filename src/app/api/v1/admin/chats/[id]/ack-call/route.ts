import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { acknowledgeChatEscalation } from "@/lib/chat-escalation";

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
    const ok = await acknowledgeChatEscalation(id);
    if (!ok) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Sesi chat tidak ditemukan." },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: { id } });
  } catch (error) {
    console.error("Gagal mematikan alarm chat:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Gagal mematikan alarm chat." },
      },
      { status: 500 }
    );
  }
}
