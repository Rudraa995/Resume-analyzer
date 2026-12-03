import { NextRequest, NextResponse } from "next/server";
import {
  errorMessage,
  fieldErrors,
  getAuthSession,
} from "@/lib/api-helpers";
import { preferencesSchema } from "@/lib/settings-schema";
import { getUserSettings, updateUserSettings } from "@/lib/settings";

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getUserSettings(session.user.id));
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = preferencesSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Check the highlighted fields", issues: fieldErrors(parsed.error) },
        { status: 400 }
      );
    }

    const settings = await updateUserSettings(session.user.id, parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 400 });
  }
}
