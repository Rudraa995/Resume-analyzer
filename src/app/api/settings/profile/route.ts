import { NextRequest, NextResponse } from "next/server";
import {
  errorMessage,
  fieldErrors,
  getAuthHeaders,
  getAuthSession,
} from "@/lib/api-helpers";
import { auth } from "@/lib/auth";
import { profileSchema } from "@/lib/settings-schema";
import { getUserProfile, saveUserProfile } from "@/lib/settings";

export async function PUT(req: NextRequest) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = profileSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Check the highlighted fields", issues: fieldErrors(parsed.error) },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const avatar = data.avatar ?? null;

    // Keep the better-auth user row (name/image) in sync so the shell updates.
    await auth.api.updateUser({
      body: { name: data.fullName, image: avatar },
      headers: await getAuthHeaders(),
    });

    await saveUserProfile(session.user.id, {
      phone: data.phone,
      location: data.location,
      jobTitle: data.jobTitle,
      targetRole: data.targetRole,
      experienceLevel: data.experienceLevel,
      linkedin: data.linkedin,
      github: data.github,
      portfolio: data.portfolio,
      avatar,
    });

    const profile = await getUserProfile({
      id: session.user.id,
      name: data.fullName,
      email: session.user.email,
      emailVerified: Boolean(session.user.emailVerified),
      image: avatar,
    });

    return NextResponse.json({ profile });
  } catch (error) {
    return NextResponse.json(
      { error: errorMessage(error) },
      { status: 400 }
    );
  }
}
