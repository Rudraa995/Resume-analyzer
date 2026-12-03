"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { formatDistanceToNowStrict } from "date-fns";
import {
  Eye,
  EyeOff,
  Laptop,
  Loader2,
  LogOut,
  Smartphone,
  Tablet,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  SaveButton,
  SettingsCard,
  SettingsField,
} from "@/components/settings/settings-card";
import { useUnsavedChanges } from "@/components/settings/settings-dirty";
import { authClient } from "@/lib/auth-client";
import { passwordSchema, type PasswordValues } from "@/lib/settings-schema";
import { parseUserAgent } from "@/lib/user-agent";
import { cn } from "cn";

interface SessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

const STRENGTH_LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];

function passwordScore(value: string): number {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(score, 4);
}

function PasswordField({
  label,
  error,
  autoComplete,
  visible,
  onToggle,
  registration,
}: {
  label: string;
  error?: string;
  autoComplete: string;
  visible: boolean;
  onToggle: () => void;
  registration: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  return (
    <SettingsField label={label} error={error}>
      <div className="relative">
        <Input
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          className="pr-9"
          {...registration}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-0.5 right-0.5"
          onClick={onToggle}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </Button>
      </div>
    </SettingsField>
  );
}

export function SecuritySection({
  email,
  currentSessionId,
  providers,
}: {
  email: string;
  currentSessionId: string;
  providers: string[];
}) {
  const router = useRouter();

  /* ---------------------------- password ---------------------------- */
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onChange",
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const [show, setShow] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const newPassword = form.watch("newPassword");
  const score = passwordScore(newPassword);
  const strengthClass =
    score >= 4
      ? "bg-green-600"
      : score === 3
        ? "bg-emerald-500"
        : score === 2
          ? "bg-amber-500"
          : "bg-red-500";

  useUnsavedChanges(form.formState.isDirty);

  async function changePassword(values: PasswordValues) {
    try {
      const response = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data.error || "Could not change password";
        if (/current password/i.test(message)) {
          form.setError("currentPassword", { message });
        }
        throw new Error(message);
      }
      form.reset();
      toast.success("Password changed");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not change password"
      );
    }
  }

  /* ---------------------------- sessions ---------------------------- */
  const [sessions, setSessions] = useState<SessionItem[] | null>(null);
  const [sessionsError, setSessionsError] = useState("");
  const [sessionBusy, setSessionBusy] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsError("");
    try {
      const response = await fetch("/api/settings/sessions");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load sessions");
      setSessions(data.sessions ?? []);
    } catch (error) {
      setSessionsError(
        error instanceof Error ? error.message : "Could not load sessions"
      );
      setSessions([]);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  async function signOutSession(session: SessionItem) {
    const isCurrent = session.id === currentSessionId;
    if (
      isCurrent &&
      !window.confirm("Signing out this device will end your session. Continue?")
    ) {
      return;
    }
    setSessionBusy(session.id);
    try {
      const response = await fetch(`/api/settings/sessions/${session.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not sign out");

      if (isCurrent) {
        await authClient.signOut();
        router.push("/sign-in");
        router.refresh();
        return;
      }
      setSessions((current) =>
        (current ?? []).filter((item) => item.id !== session.id)
      );
      toast.success("Device signed out");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not sign out"
      );
    } finally {
      setSessionBusy(null);
    }
  }

  async function signOutOtherDevices() {
    setSessionBusy("others");
    try {
      const response = await fetch("/api/settings/sessions/revoke-others", {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not sign out");
      await loadSessions();
      toast.success("Signed out of all other devices");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not sign out"
      );
    } finally {
      setSessionBusy(null);
    }
  }

  const otherSessions = (sessions ?? []).filter(
    (session) => session.id !== currentSessionId
  );

  /* --------------------------- danger zone -------------------------- */
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [deleting, setDeleting] = useState(false);
  const canDelete =
    confirmEmail.trim().toLowerCase() === email.trim().toLowerCase();

  async function deleteAccount() {
    if (!canDelete) return;
    setDeleting(true);
    try {
      const response = await fetch("/api/settings/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: confirmEmail.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete account");

      await authClient.signOut();
      toast.success("Account deleted");
      router.push("/sign-in");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete account"
      );
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Password */}
      <form onSubmit={form.handleSubmit(changePassword)} noValidate>
        <SettingsCard
          title="Change password"
          description="Use at least 8 characters and avoid reused passwords."
          footer={
            <SaveButton
              dirty={form.formState.isDirty}
              saving={form.formState.isSubmitting}
              label="Update password"
            />
          }
        >
          <div className="grid gap-4">
            <PasswordField
              label="Current password"
              autoComplete="current-password"
              error={form.formState.errors.currentPassword?.message}
              visible={show.current}
              onToggle={() =>
                setShow((value) => ({ ...value, current: !value.current }))
              }
              registration={form.register("currentPassword")}
            />

            <PasswordField
              label="New password"
              autoComplete="new-password"
              error={form.formState.errors.newPassword?.message}
              visible={show.next}
              onToggle={() =>
                setShow((value) => ({ ...value, next: !value.next }))
              }
              registration={form.register("newPassword")}
            />

            <div className="space-y-1.5">
              <div className="flex gap-1" aria-hidden>
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-1 flex-1 rounded-full bg-muted transition-colors",
                      newPassword && index < score ? strengthClass : ""
                    )}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Strength:{" "}
                <span className="font-medium text-foreground">
                  {newPassword ? STRENGTH_LABELS[score] : "—"}
                </span>
              </p>
            </div>

            <PasswordField
              label="Confirm new password"
              autoComplete="new-password"
              error={form.formState.errors.confirmPassword?.message}
              visible={show.confirm}
              onToggle={() =>
                setShow((value) => ({ ...value, confirm: !value.confirm }))
              }
              registration={form.register("confirmPassword")}
            />
          </div>
        </SettingsCard>
      </form>

      {/* Sessions */}
      <SettingsCard
        title="Active sessions"
        description="Devices currently signed in to your account."
        footer={
          <Button
            type="button"
            variant="outline"
            onClick={signOutOtherDevices}
            disabled={
              sessionBusy !== null ||
              sessions === null ||
              otherSessions.length === 0
            }
          >
            {sessionBusy === "others" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            Sign out of all other devices
          </Button>
        }
      >
        {sessions === null ? (
          <div className="space-y-3">
            {[0, 1].map((index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-7 w-20" />
              </div>
            ))}
          </div>
        ) : sessionsError ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <p className="text-sm text-muted-foreground">{sessionsError}</p>
            <Button type="button" variant="outline" size="sm" onClick={loadSessions}>
              Retry
            </Button>
          </div>
        ) : (
          <ul className="divide-y">
            {sessions.map((session) => {
              const agent = parseUserAgent(session.userAgent);
              const isCurrent = session.id === currentSessionId;
              const Icon =
                agent.device === "mobile"
                  ? Smartphone
                  : agent.device === "tablet"
                    ? Tablet
                    : Laptop;
              return (
                <li
                  key={session.id}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <Icon className="size-4 text-muted-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                      {agent.browser} on {agent.os}
                      {isCurrent ? (
                        <Badge variant="secondary" className="font-normal">
                          This device
                        </Badge>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Last active{" "}
                      {formatDistanceToNowStrict(new Date(session.updatedAt), {
                        addSuffix: true,
                      })}
                      {session.ipAddress ? ` · ${session.ipAddress}` : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => signOutSession(session)}
                    disabled={sessionBusy !== null}
                  >
                    {sessionBusy === session.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <LogOut className="size-4" />
                    )}
                    Sign out
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </SettingsCard>

      {/* Connected accounts — only when a social provider is configured */}
      {providers.length > 0 ? (
        <SettingsCard
          title="Connected accounts"
          description="Sign in faster with a linked provider."
        >
          <ul className="divide-y">
            {providers.map((provider) => (
              <li
                key={provider}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="text-sm font-medium capitalize">
                  {provider}
                </span>
                <span className="text-xs text-muted-foreground">
                  Configured in Better Auth
                </span>
              </li>
            ))}
          </ul>
        </SettingsCard>
      ) : null}

      {/* Danger zone */}
      <SettingsCard
        title="Danger zone"
        description="Irreversible actions for your account."
        className="border-destructive/40 ring-destructive/20"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div>
              <p className="text-sm font-medium">Delete account</p>
              <p className="text-xs text-muted-foreground">
                Removes your account, resumes, analyses and ATS results.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setConfirmEmail("");
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="size-4" />
            Delete account
          </Button>
        </div>
      </SettingsCard>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account, resumes, analyses and ATS
              results. This cannot be undone. Type{" "}
              <span className="font-medium text-foreground">{email}</span> to
              confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <Input
            value={confirmEmail}
            onChange={(event) => setConfirmEmail(event.target.value)}
            placeholder={email}
            aria-label="Type your email to confirm"
            autoComplete="off"
          />

          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={deleteAccount}
              disabled={!canDelete || deleting}
            >
              {deleting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              Delete account
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
