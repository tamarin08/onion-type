"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { SerializedSettings } from "@/lib/db-helpers";

type SettingsPatch = Partial<
  Omit<SerializedSettings, "id" | "updatedAt">
>;

interface SettingsContextValue {
  settings: SerializedSettings;
  updateSettings: (patch: SettingsPatch) => Promise<void>;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  savingSettings: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({
  initialSettings,
  children,
}: {
  initialSettings: SerializedSettings;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<SerializedSettings>(initialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const pendingPatchRef = useRef<SettingsPatch>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);

  const flushPatch = useCallback(async () => {
    const payload = pendingPatchRef.current;
    pendingPatchRef.current = {};
    if (Object.keys(payload).length === 0) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.settings) {
          setSettings((prev) => ({
            ...data.settings,
            ...pendingPatchRef.current,
          }));
        }
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
    } finally {
      setSavingSettings(false);
    }
  }, []);

  const updateSettings = useCallback(
    async (patch: SettingsPatch) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void flushPatch();
      }, 120);
    },
    [flushPatch]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        updateSettings,
        settingsOpen,
        setSettingsOpen,
        savingSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return ctx;
}
