"use client";

import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SaveButton,
  SettingsCard,
  SettingsField,
  SettingsSwitchRow,
} from "@/components/settings/settings-card";
import { useUnsavedChanges } from "@/components/settings/settings-dirty";
import {
  preferencesSchema,
  type PreferencesValues,
} from "@/lib/settings-schema";
import {
  buildPdfFileName,
  PDF_NAME_FORMAT_OPTIONS,
  type Strictness,
  type TemplateName,
  type Tone,
  type UserSettings,
} from "@/lib/settings-defaults";
import { invalidatePreferences } from "@/lib/use-preferences";

const TEMPLATE_LABELS: Record<TemplateName, string> = {
  classic: "Classic",
  modern: "Modern",
  minimal: "Minimal",
};

const STRICTNESS_LABELS: Record<Strictness, string> = {
  lenient: "Lenient",
  standard: "Standard",
  strict: "Strict",
};

const STRICTNESS_HINTS: Record<Strictness, string> = {
  lenient: "Encouraging scores, focuses on the big wins.",
  standard: "Balanced, consistent scoring (recommended).",
  strict: "Harsh scoring; penalizes weak bullets and formatting.",
};

const TONE_LABELS: Record<Tone, string> = {
  professional: "Professional",
  concise: "Concise",
  confident: "Confident",
};

export function AnalysisForm({ settings }: { settings: UserSettings }) {
  const form = useForm<PreferencesValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      targetRole: settings.targetRole,
      targetIndustry: settings.targetIndustry,
      defaultTemplate: settings.defaultTemplate,
      analysisStrictness: settings.analysisStrictness,
      rewriteTone: settings.rewriteTone,
      saveHistory: settings.saveHistory,
      deleteResumeAfterAnalysis: settings.deleteResumeAfterAnalysis,
      pdfNameFormat: settings.pdfNameFormat,
    },
  });

  const { formState, watch, setValue, reset } = form;
  const strictness = watch("analysisStrictness");
  const pdfExample = buildPdfFileName(
    watch("pdfNameFormat"),
    "Rudra Lakhani",
    watch("targetRole") || "Product Designer"
  );

  useUnsavedChanges(formState.isDirty);

  async function onSubmit(values: PreferencesValues) {
    try {
      const response = await fetch("/api/settings/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not save preferences");
      }
      reset({
        targetRole: data.settings.targetRole,
        targetIndustry: data.settings.targetIndustry,
        defaultTemplate: data.settings.defaultTemplate,
        analysisStrictness: data.settings.analysisStrictness,
        rewriteTone: data.settings.rewriteTone,
        saveHistory: data.settings.saveHistory,
        deleteResumeAfterAnalysis: data.settings.deleteResumeAfterAnalysis,
        pdfNameFormat: data.settings.pdfNameFormat,
      });
      invalidatePreferences();
      toast.success("Preferences saved");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save preferences"
      );
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <SettingsCard
          title="Resume & analysis defaults"
          description="Pre-fills the tools so you don't repeat yourself."
          footer={
            <SaveButton
              dirty={formState.isDirty}
              saving={formState.isSubmitting}
            />
          }
        >
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <SettingsField
                label="Default target role"
                htmlFor="pref-target-role"
                hint="Pre-fills the ATS Checker and JD Matcher."
                error={formState.errors.targetRole?.message}
              >
                <Input
                  id="pref-target-role"
                  placeholder="Senior Frontend Engineer"
                  {...form.register("targetRole")}
                />
              </SettingsField>

              <SettingsField
                label="Default industry"
                htmlFor="pref-target-industry"
                hint="Adds context to keyword analysis."
                error={formState.errors.targetIndustry?.message}
              >
                <Input
                  id="pref-target-industry"
                  placeholder="SaaS, Fintech, Healthcare…"
                  {...form.register("targetIndustry")}
                />
              </SettingsField>

              <SettingsField
                label="Default resume template"
                hint="Used when you create a new resume."
                error={formState.errors.defaultTemplate?.message}
              >
                <Select
                  value={watch("defaultTemplate")}
                  onValueChange={(value) =>
                    setValue("defaultTemplate", value as TemplateName, {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(value) =>
                        TEMPLATE_LABELS[value as TemplateName] ?? "Classic"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TEMPLATE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsField>

              <SettingsField
                label="Analysis strictness"
                hint={STRICTNESS_HINTS[strictness]}
                error={formState.errors.analysisStrictness?.message}
              >
                <Select
                  value={watch("analysisStrictness")}
                  onValueChange={(value) =>
                    setValue("analysisStrictness", value as Strictness, {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(value) =>
                        STRICTNESS_LABELS[value as Strictness] ?? "Standard"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STRICTNESS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsField>

              <SettingsField
                label="AI rewrite tone"
                hint="Used by the Resume Builder's improve action."
                error={formState.errors.rewriteTone?.message}
              >
                <Select
                  value={watch("rewriteTone")}
                  onValueChange={(value) =>
                    setValue("rewriteTone", value as Tone, {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(value) =>
                        TONE_LABELS[value as Tone] ?? "Professional"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TONE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsField>

              <SettingsField
                label="Default PDF file name"
                error={formState.errors.pdfNameFormat?.message}
              >
                <Select
                  value={watch("pdfNameFormat")}
                  onValueChange={(value) =>
                    setValue("pdfNameFormat", value as PreferencesValues["pdfNameFormat"], {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(value) =>
                        PDF_NAME_FORMAT_OPTIONS.find(
                          (option) => option.value === value
                        )?.label ?? "Full Name_Resume"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PDF_NAME_FORMAT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">
                  <FileText className="size-3.5" />
                  Example:{" "}
                  <span className="font-medium text-foreground">{pdfExample}</span>
                </p>
              </SettingsField>
            </div>

            <div className="divide-y rounded-xl border px-4">
              <SettingsSwitchRow
                title="Save analysis history"
                description="Keep completed analyses on your dashboard."
              >
                <Switch
                  checked={watch("saveHistory")}
                  onCheckedChange={(checked) =>
                    setValue("saveHistory", checked, { shouldDirty: true })
                  }
                  aria-label="Save analysis history"
                />
              </SettingsSwitchRow>

              <SettingsSwitchRow
                title="Delete uploaded resume after analysis"
                description="The file is not kept after the analysis finishes."
              >
                <Switch
                  checked={watch("deleteResumeAfterAnalysis")}
                  onCheckedChange={(checked) =>
                    setValue("deleteResumeAfterAnalysis", checked, {
                      shouldDirty: true,
                    })
                  }
                  aria-label="Delete uploaded resume after analysis"
                />
              </SettingsSwitchRow>
            </div>
          </div>
        </SettingsCard>
      </form>

      <div className="flex items-start gap-2 rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
        <Sparkles className="mt-0.5 size-3.5 shrink-0" />
        <p>
          These defaults are applied the next time you open a tool. Existing
          records are not changed.
        </p>
      </div>
    </div>
  );
}
