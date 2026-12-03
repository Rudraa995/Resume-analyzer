"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlignJustify, Check, Monitor, Moon, Rows3, Sun } from "lucide-react";
import { cn } from "cn";
import { SaveButton, SettingsCard } from "@/components/settings/settings-card";
import { useUnsavedChanges } from "@/components/settings/settings-dirty";
import {
  appearanceSchema,
  type AppearanceValues,
} from "@/lib/settings-schema";
import {
  ACCENTS,
  type Accent,
  type Density,
  type ThemeName,
  type UserSettings,
} from "@/lib/settings-defaults";

const THEME_OPTIONS: Array<{
  value: ThemeName;
  label: string;
  icon: typeof Sun;
  previewClass: string;
}> = [
  { value: "light", label: "Light", icon: Sun, previewClass: "bg-white" },
  { value: "dark", label: "Dark", icon: Moon, previewClass: "bg-zinc-950" },
  {
    value: "system",
    label: "System",
    icon: Monitor,
    previewClass: "bg-gradient-to-r from-white to-zinc-950",
  },
];

const DENSITY_OPTIONS: Array<{
  value: Density;
  label: string;
  description: string;
  icon: typeof Rows3;
}> = [
  {
    value: "comfortable",
    label: "Comfortable",
    description: "More breathing room between elements.",
    icon: Rows3,
  },
  {
    value: "compact",
    label: "Compact",
    description: "Fits more content on screen.",
    icon: AlignJustify,
  },
];

const ACCENT_SWATCH: Record<Accent, string> = {
  neutral: "bg-foreground",
  blue: "bg-blue-500",
  violet: "bg-violet-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
};

const ACCENT_LABEL: Record<Accent, string> = {
  neutral: "Neutral",
  blue: "Blue",
  violet: "Violet",
  emerald: "Emerald",
  amber: "Amber",
};

export function AppearanceForm({
  settings,
}: {
  settings: Pick<UserSettings, "theme" | "density" | "accent">;
}) {
  const { theme: activeTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const synced = useRef(false);

  const form = useForm<AppearanceValues>({
    resolver: zodResolver(appearanceSchema),
    defaultValues: settings,
  });

  const { formState, watch, setValue, getValues, reset } = form;
  const selectedTheme = watch("theme");
  const selectedDensity = watch("density");
  const selectedAccent = watch("accent");

  useEffect(() => setMounted(true), []);

  // Match the selector to the theme actually in effect, without forcing a change.
  useEffect(() => {
    if (!mounted || !activeTheme || synced.current) return;
    synced.current = true;
    reset({ ...getValues(), theme: activeTheme as ThemeName });
  }, [mounted, activeTheme, getValues, reset]);

  useUnsavedChanges(formState.isDirty);

  function chooseTheme(value: ThemeName) {
    setTheme(value);
    setValue("theme", value, { shouldDirty: true });
  }

  function chooseDensity(value: Density) {
    setValue("density", value, { shouldDirty: true });
    document.documentElement.dataset.density = value;
  }

  function chooseAccent(value: Accent) {
    setValue("accent", value, { shouldDirty: true });
    document.documentElement.dataset.accent = value;
  }

  async function onSubmit(values: AppearanceValues) {
    try {
      const response = await fetch("/api/settings/appearance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not save appearance");
      }
      reset({
        theme: data.settings.theme,
        density: data.settings.density,
        accent: data.settings.accent,
      });
      toast.success("Appearance saved");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save appearance"
      );
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <SettingsCard
        title="Appearance"
        description="Pick how the app looks. Changes apply instantly."
        footer={
          <SaveButton
            dirty={formState.isDirty}
            saving={formState.isSubmitting}
          />
        }
      >
        <div className="space-y-8">
          {/* Theme */}
          <div className="space-y-3">
            <p className="text-sm font-medium">Theme</p>
            <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Theme">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = mounted ? selectedTheme === option.value : false;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => chooseTheme(option.value)}
                    className={cn(
                      "group rounded-xl border p-2 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      selected
                        ? "border-foreground/40 bg-muted/60"
                        : "border-border hover:bg-muted/40"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "block h-16 w-full overflow-hidden rounded-lg border",
                        option.previewClass
                      )}
                    >
                      <span className="m-2 block h-2 w-12 rounded-full bg-muted-foreground/40" />
                      <span className="mx-2 block h-1.5 w-20 rounded-full bg-muted-foreground/25" />
                      <span className="mx-2 mt-1 block h-1.5 w-14 rounded-full bg-muted-foreground/20" />
                    </span>
                    <span className="mt-2 flex items-center justify-between gap-2 px-1 pb-1 text-sm font-medium">
                      <span className="flex items-center gap-1.5">
                        <Icon className="size-3.5" />
                        {option.label}
                      </span>
                      {selected ? <Check className="size-4 text-primary" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              System follows your operating system preference.
            </p>
          </div>

          {/* Density */}
          <div className="space-y-3">
            <p className="text-sm font-medium">Layout density</p>
            <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Layout density">
              {DENSITY_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = selectedDensity === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => chooseDensity(option.value)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      selected
                        ? "border-foreground/40 bg-muted/60"
                        : "border-border hover:bg-muted/40"
                    )}
                  >
                    <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        {option.label}
                        {selected ? <Check className="size-3.5 text-primary" /> : null}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium">Accent color</p>
              <p className="text-xs text-muted-foreground">
                Used for primary buttons, links and focus rings.
              </p>
            </div>
            <div className="flex flex-wrap gap-3" role="group" aria-label="Accent color">
              {ACCENTS.map((accent) => {
                const selected = selectedAccent === accent;
                return (
                  <button
                    key={accent}
                    type="button"
                    aria-pressed={selected}
                    aria-label={ACCENT_LABEL[accent]}
                    title={ACCENT_LABEL[accent]}
                    onClick={() => chooseAccent(accent)}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full border-2 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      selected
                        ? "border-foreground"
                        : "border-transparent hover:border-muted-foreground/40"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full",
                        ACCENT_SWATCH[accent]
                      )}
                    >
                      {selected ? (
                        <Check className="size-3.5 text-background" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </SettingsCard>
    </form>
  );
}
