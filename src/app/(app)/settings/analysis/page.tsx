import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserSettings } from "@/lib/settings";
import { AnalysisForm } from "@/components/settings/analysis-form";

export const metadata = {
  title: "Resume & analysis settings",
};

export default async function AnalysisSettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  return <AnalysisForm settings={await getUserSettings(session.user.id)} />;
}
