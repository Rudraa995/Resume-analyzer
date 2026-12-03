import { NextResponse } from "next/server";
import {
  errorMessage,
  getAuthHeaders,
  getAuthSession,
} from "@/lib/api-helpers";
import { auth } from "@/lib/auth";

export async function POST() {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await auth.api.revokeOtherSessions({ headers: await getAuthHeaders() });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 400 });
  }
}
