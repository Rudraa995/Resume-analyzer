"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

interface SettingsDirtyState {
  dirty: boolean;
  setDirty: (value: boolean) => void;
}

const SettingsDirtyContext = createContext<SettingsDirtyState>({
  dirty: false,
  setDirty: () => {},
});

export function SettingsDirtyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dirty, setDirty] = useState(false);

  // Warn on tab close / refresh while a form has unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const value = useMemo(() => ({ dirty, setDirty }), [dirty]);

  return (
    <SettingsDirtyContext.Provider value={value}>
      {children}
    </SettingsDirtyContext.Provider>
  );
}

export function useSettingsDirty() {
  return useContext(SettingsDirtyContext);
}

/** Registers a form's dirty state with the settings shell. */
export function useUnsavedChanges(isDirty: boolean) {
  const { setDirty } = useSettingsDirty();
  useEffect(() => {
    setDirty(isDirty);
    return () => setDirty(false);
  }, [isDirty, setDirty]);
}

export function confirmDiscardChanges(dirty: boolean): boolean {
  if (!dirty) return true;
  return window.confirm("You have unsaved changes. Leave this page?");
}
