import { SettingsShell } from "@/components/settings/settings-shell";

export const metadata = {
  title: "Settings",
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, security, appearance and tool defaults.
        </p>
      </header>
      <SettingsShell>{children}</SettingsShell>
    </div>
  );
}
