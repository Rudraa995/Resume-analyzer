import { NextResponse } from "next/server";
import {
  errorMessage,
  getAuthHeaders,
  getAuthSession,
} from "@/lib/api-helpers";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessions = await auth.api.listSessions({
      headers: await getAuthHeaders(),
    });

    return NextResponse.json({
      currentSessionId: session.session.id,
      sessions: sessions.map((item) => ({
        id: item.id,
        userAgent: item.userAgent ?? null,
        ipAddress: item.ipAddress ?? null,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        expiresAt: item.expiresAt,
      })),
    });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 400 });
  }
}
