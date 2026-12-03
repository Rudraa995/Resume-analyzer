import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SecuritySection } from "@/components/settings/security-section";

export const metadata = {
  title: "Account & security",
};

/**
 * Social providers are not configured in `src/lib/auth.ts` (email/password
 * only), so the connected-accounts card stays hidden. Add the provider to
 * this array when one is configured in Better Auth.
 */
const CONFIGURED_SOCIAL_PROVIDERS: string[] = [];

export default async function SecuritySettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  return (
    <SecuritySection
      email={session.user.email}
      currentSessionId={session.session.id}
      providers={CONFIGURED_SOCIAL_PROVIDERS}
    />
  );
}
