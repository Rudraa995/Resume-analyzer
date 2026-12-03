import { NextRequest, NextResponse } from "next/server";
import {
  errorMessage,
  getAuthSession,
} from "@/lib/api-helpers";
import { deleteAccountSchema } from "@/lib/settings-schema";
import { deleteUserAccount } from "@/lib/settings";

export async function DELETE(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = deleteAccountSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter your email address" }, { status: 400 });
    }

    if (
      parsed.data.email.trim().toLowerCase() !==
      session.user.email.toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Email does not match your account" },
        { status: 400 }
      );
    }

    await deleteUserAccount(session.user.id, session.user.email);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
  }
}
