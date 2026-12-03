"use client";

import { SettingsDirtyProvider } from "./settings-dirty";
import { SettingsNav } from "./settings-nav";

export function SettingsShell({ children }: { children: React.ReactNode }) {
  return (
    <SettingsDirtyProvider>
      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <SettingsNav />
        <div className="min-w-0">{children}</div>
      </div>
    </SettingsDirtyProvider>
  );
}
