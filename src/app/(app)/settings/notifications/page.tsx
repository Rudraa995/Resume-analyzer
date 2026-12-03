import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserSettings } from "@/lib/settings";
import { NotificationsForm } from "@/components/settings/notifications-form";

export const metadata = {
  title: "Notification settings",
};

export default async function NotificationsSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const settings = await getUserSettings(session.user.id);

  return (
    <NotificationsForm
      settings={{
        notifyAnalysisComplete: settings.notifyAnalysisComplete,
        notifyWeeklySummary: settings.notifyWeeklySummary,
        notifyProductTips: settings.notifyProductTips,
        notifySecurityAlerts: settings.notifySecurityAlerts,
      }}
    />
  );
}
