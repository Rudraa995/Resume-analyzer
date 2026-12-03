"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/settings-defaults";

let cache: UserSettings | null = null;

/** Clears the cached preferences (call after saving settings). */
export function invalidatePreferences() {
  cache = null;
}

/**
 * Reads the user's tool preferences once per page (module-cached).
 * Falls back to defaults when unauthenticated or unavailable.
 */
export function useUserPreferences(): UserSettings {
  const [preferences, setPreferences] = useState<UserSettings>(
    cache ?? DEFAULT_SETTINGS
  );

  useEffect(() => {
    if (cache) return;
    let cancelled = false;

    fetch("/api/settings/preferences")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !data || data.error) return;
        cache = data as UserSettings;
        setPreferences(cache);
      })
      .catch(() => {
        // Defaults are fine when preferences cannot be loaded.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return preferences;
}
