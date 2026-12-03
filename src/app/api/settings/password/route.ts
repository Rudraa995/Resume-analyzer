import { NextRequest, NextResponse } from "next/server";
import {
  errorMessage,
  getAuthHeaders,
  getAuthSession,
} from "@/lib/api-helpers";
import { auth } from "@/lib/auth";
import { passwordPayloadSchema } from "@/lib/settings-schema";

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = passwordPayloadSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password" },
        { status: 400 }
      );
    }

    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: false,
      },
      headers: await getAuthHeaders(),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: errorMessage(error) },
      { status: 400 }
    );
  }
}
