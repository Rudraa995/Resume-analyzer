import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserSettings } from "@/lib/settings";
import { AppearanceForm } from "@/components/settings/appearance-form";

export const metadata = {
  title: "Appearance settings",
};

export default async function AppearanceSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const settings = await getUserSettings(session.user.id);

  return (
    <AppearanceForm
      settings={{
        theme: settings.theme,
        density: settings.density,
        accent: settings.accent,
      }}
    />
  );
}
