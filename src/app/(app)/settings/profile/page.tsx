import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserProfile } from "@/lib/settings";
import { ProfileForm } from "@/components/settings/profile-form";

export const metadata = {
  title: "Profile settings",
};

export default async function ProfileSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const profile = await getUserProfile(session.user);

  return <ProfileForm profile={profile} />;
}
