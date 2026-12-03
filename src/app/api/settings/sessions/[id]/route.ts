import { NextResponse } from "next/server";
import {
  errorMessage,
  getAuthHeaders,
  getAuthSession,
} from "@/lib/api-helpers";
import { auth } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const headers = await getAuthHeaders();
    const sessions = await auth.api.listSessions({ headers });
    const target = sessions.find((item) => item.id === id);
    if (!target) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    await auth.api.revokeSession({ body: { token: target.token }, headers });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 400 });
  }
}
