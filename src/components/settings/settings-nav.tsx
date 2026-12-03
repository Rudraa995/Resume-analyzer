"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  FileText,
  Palette,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { confirmDiscardChanges, useSettingsDirty } from "./settings-dirty";

const ITEMS: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/settings/profile", label: "Profile", icon: User },
  { href: "/settings/security", label: "Account & Security", icon: ShieldCheck },
  { href: "/settings/appearance", label: "Appearance", icon: Palette },
  { href: "/settings/analysis", label: "Resume & Analysis", icon: FileText },
  { href: "/settings/notifications", label: "Notifications", icon: Bell },
];

export function SettingsNav() {
  const pathname = usePathname();
  const { dirty } = useSettingsDirty();

  return (
    <nav
      aria-label="Settings sections"
      className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
    >
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={(event) => {
              if (!confirmDiscardChanges(dirty)) event.preventDefault();
            }}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
