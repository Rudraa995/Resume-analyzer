"use client";

import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  SaveButton,
  SettingsCard,
  SettingsSwitchRow,
} from "@/components/settings/settings-card";
import { useUnsavedChanges } from "@/components/settings/settings-dirty";
import {
  notificationsSchema,
  type NotificationsValues,
} from "@/lib/settings-schema";
import type { UserSettings } from "@/lib/settings-defaults";

export function NotificationsForm({
  settings,
}: {
  settings: Pick<
    UserSettings,
    | "notifyAnalysisComplete"
    | "notifyWeeklySummary"
    | "notifyProductTips"
    | "notifySecurityAlerts"
  >;
}) {
  const form = useForm<NotificationsValues>({
    resolver: zodResolver(notificationsSchema),
    defaultValues: {
      notifyAnalysisComplete: settings.notifyAnalysisComplete,
      notifyWeeklySummary: settings.notifyWeeklySummary,
      notifyProductTips: settings.notifyProductTips,
      notifySecurityAlerts: true,
    },
  });

  const { formState, watch, setValue, reset } = form;
  useUnsavedChanges(formState.isDirty);

  async function onSubmit(values: NotificationsValues) {
    try {
      const response = await fetch("/api/settings/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not save notifications");
      }
      reset({
        notifyAnalysisComplete: data.settings.notifyAnalysisComplete,
        notifyWeeklySummary: data.settings.notifyWeeklySummary,
        notifyProductTips: data.settings.notifyProductTips,
        notifySecurityAlerts: true,
      });
      toast.success("Notification preferences saved");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save notifications"
      );
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <SettingsCard
        title="Notifications"
        description="Choose what we should tell you about."
        footer={
          <SaveButton
            dirty={formState.isDirty}
            saving={formState.isSubmitting}
          />
        }
      >
        <div className="divide-y rounded-xl border px-4">
          <SettingsSwitchRow
            title="Analysis complete email"
            description="Get an email when a resume analysis finishes."
          >
            <Switch
              checked={watch("notifyAnalysisComplete")}
              onCheckedChange={(checked) =>
                setValue("notifyAnalysisComplete", checked, {
                  shouldDirty: true,
                })
              }
              aria-label="Analysis complete email"
            />
          </SettingsSwitchRow>

          <SettingsSwitchRow
            title="Weekly progress summary"
            description="A weekly digest of your scores, checks and matches."
          >
            <Switch
              checked={watch("notifyWeeklySummary")}
              onCheckedChange={(checked) =>
                setValue("notifyWeeklySummary", checked, {
                  shouldDirty: true,
                })
              }
              aria-label="Weekly progress summary"
            />
          </SettingsSwitchRow>

          <SettingsSwitchRow
            title="Product tips and updates"
            description="Occasional tips about new features."
          >
            <Switch
              checked={watch("notifyProductTips")}
              onCheckedChange={(checked) =>
                setValue("notifyProductTips", checked, {
                  shouldDirty: true,
                })
              }
              aria-label="Product tips and updates"
            />
          </SettingsSwitchRow>

          <SettingsSwitchRow
            title="Security alerts"
            description="Important account and sign-in activity. Always on."
          >
            <Switch
              checked
              disabled
              aria-label="Security alerts (always on)"
            />
          </SettingsSwitchRow>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="size-3.5" />
          Email delivery coming soon — your preferences are saved for when it
          launches.
        </p>
      </SettingsCard>
    </form>
  );
}
