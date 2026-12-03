import { headers } from "next/headers";
import { AppShell } from "@/components/AppShell";
import { auth } from "@/lib/auth";
import { getUserSettings } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/settings-defaults";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  const settings = session?.user?.id
    ? await getUserSettings(session.user.id)
    : DEFAULT_SETTINGS;

  return (
    <AppShell density={settings.density} accent={settings.accent}>
      {children}
    </AppShell>
  );
}
