"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BadgeCheck, ImagePlus, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SettingsCard,
  SettingsField,
  SaveButton,
} from "@/components/settings/settings-card";
import { useUnsavedChanges } from "@/components/settings/settings-dirty";
import { authClient } from "@/lib/auth-client";
import { EXPERIENCE_LEVELS } from "@/lib/settings-defaults";
import { profileSchema, type ProfileValues } from "@/lib/settings-schema";
import type { ProfileData } from "@/lib/settings";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U"
  );
}

export function ProfileForm({ profile }: { profile: ProfileData }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile.fullName,
      phone: profile.phone,
      location: profile.location,
      jobTitle: profile.jobTitle,
      targetRole: profile.targetRole,
      experienceLevel: (profile.experienceLevel || "") as ProfileValues["experienceLevel"],
      linkedin: profile.linkedin,
      github: profile.github,
      portfolio: profile.portfolio,
      avatar: profile.avatar,
    },
  });

  const { formState, watch, setValue, setError, reset } = form;
  const avatar = watch("avatar");
  const fullName = watch("fullName");
  useUnsavedChanges(formState.isDirty);

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Use a JPG, PNG or WebP image");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Image must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setValue("avatar", String(reader.result), { shouldDirty: true });
    };
    reader.onerror = () => toast.error("Could not read that image");
    reader.readAsDataURL(file);
  }

  async function onSubmit(values: ProfileValues) {
    try {
      const response = await fetch("/api/settings/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();

      if (!response.ok) {
        if (data.issues) {
          for (const [field, message] of Object.entries(data.issues)) {
            setError(field as keyof ProfileValues, {
              message: String(message),
            });
          }
        }
        throw new Error(data.error || "Could not save your profile");
      }

      reset({
        ...(data.profile as ProfileData),
        experienceLevel: (data.profile.experienceLevel ||
          "") as ProfileValues["experienceLevel"],
      });

      // Refresh the client session so the shell shows the new name/avatar.
      await authClient.getSession();
      router.refresh();
      toast.success("Profile updated");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save your profile"
      );
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <SettingsCard
        title="Profile"
        description="This information appears on your account and pre-fills some tools."
        footer={
          <SaveButton
            dirty={formState.isDirty}
            saving={formState.isSubmitting}
          />
        }
      >
        <div className="space-y-6">
          {/* Avatar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar className="size-16">
              {avatar ? <AvatarImage src={avatar} alt="Profile picture" /> : null}
              <AvatarFallback className="text-base">
                {initialsOf(fullName)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus className="size-4" />
                  Upload photo
                </Button>
                {avatar ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setValue("avatar", null, { shouldDirty: true })
                    }
                  >
                    <Trash2 className="size-4" />
                    Remove
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                JPG, PNG or WebP. Max 2MB.
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <SettingsField
              label="Full name"
              htmlFor="fullName"
              error={formState.errors.fullName?.message}
            >
              <Input
                id="fullName"
                autoComplete="name"
                {...form.register("fullName")}
              />
            </SettingsField>

            <SettingsField label="Email" htmlFor="email">
              <div className="flex items-center gap-2">
                <Input
                  id="email"
                  value={profile.email}
                  readOnly
                  disabled
                  className="disabled:opacity-100"
                />
                {profile.emailVerified ? (
                  <Badge variant="secondary" className="shrink-0 gap-1">
                    <BadgeCheck className="size-3" />
                    Verified
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="shrink-0 text-muted-foreground"
                  >
                    Unverified
                  </Badge>
                )}
              </div>
            </SettingsField>

            <SettingsField
              label="Phone"
              htmlFor="phone"
              error={formState.errors.phone?.message}
            >
              <Input
                id="phone"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+1 555 123 4567"
                {...form.register("phone")}
              />
            </SettingsField>

            <SettingsField
              label="Location"
              htmlFor="location"
              error={formState.errors.location?.message}
            >
              <Input
                id="location"
                autoComplete="address-level2"
                placeholder="City, Country"
                {...form.register("location")}
              />
            </SettingsField>

            <SettingsField
              label="Current job title"
              htmlFor="jobTitle"
              error={formState.errors.jobTitle?.message}
            >
              <Input
                id="jobTitle"
                placeholder="Software Engineer"
                {...form.register("jobTitle")}
              />
            </SettingsField>

            <SettingsField
              label="Target job role"
              htmlFor="targetRole"
              error={formState.errors.targetRole?.message}
            >
              <Input
                id="targetRole"
                placeholder="Senior Frontend Engineer"
                {...form.register("targetRole")}
              />
            </SettingsField>

            <SettingsField
              label="Experience level"
              error={formState.errors.experienceLevel?.message}
            >
              <Select
                value={watch("experienceLevel") || null}
                onValueChange={(value) =>
                  setValue(
                    "experienceLevel",
                    (value ?? "") as ProfileValues["experienceLevel"],
                    { shouldDirty: true, shouldValidate: true }
                  )
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select experience" />
                </SelectTrigger>
                <SelectContent>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsField>

            <SettingsField
              label="LinkedIn"
              htmlFor="linkedin"
              error={formState.errors.linkedin?.message}
            >
              <Input
                id="linkedin"
                placeholder="https://linkedin.com/in/you"
                {...form.register("linkedin")}
              />
            </SettingsField>

            <SettingsField
              label="GitHub"
              htmlFor="github"
              error={formState.errors.github?.message}
            >
              <Input
                id="github"
                placeholder="https://github.com/you"
                {...form.register("github")}
              />
            </SettingsField>

            <SettingsField
              label="Portfolio"
              htmlFor="portfolio"
              error={formState.errors.portfolio?.message}
            >
              <Input
                id="portfolio"
                placeholder="https://your-site.com"
                {...form.register("portfolio")}
              />
            </SettingsField>
          </div>
        </div>
      </SettingsCard>
    </form>
  );
}
