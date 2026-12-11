"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Monitor } from "lucide-react";
import {
  ASPECT_RATIO_PRESETS,
  THEME_OPTIONS,
  type ThemeId,
} from "@/lib/constants";
import { useSettings } from "./SettingsContext";

export function AspectRatioDropdown({
  align = "right",
}: {
  align?: "left" | "right";
}) {
  const { settings, updateSettings } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current =
    ASPECT_RATIO_PRESETS.find((p) => p.id === settings.aspectRatio) ??
    ASPECT_RATIO_PRESETS[0];

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Change display aspect ratio"
        title={`Display dimensions: ${current.label} (${current.resolution})`}
        className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] px-2 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
      >
        <Monitor className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
        <span style={{ fontFamily: "var(--font-mono-ui)" }}>{current.label}</span>
        <ChevronDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 mt-1.5 w-56 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1.5 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
            Display Dimensions
          </div>
          {ASPECT_RATIO_PRESETS.map((preset) => {
            const selected = preset.id === settings.aspectRatio;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  void updateSettings({ aspectRatio: preset.id });
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[12px] transition-colors ${
                  selected
                    ? "bg-[var(--accent-soft)] font-medium text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-10 shrink-0 font-semibold text-[var(--ink-primary)]"
                    style={{ fontFamily: "var(--font-mono-ui)" }}
                  >
                    {preset.label}
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {preset.resolution}
                  </span>
                </div>
                {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ThemeDropdown({
  align = "right",
  compactLabel = false,
}: {
  align?: "left" | "right";
  compactLabel?: boolean;
}) {
  const { settings, updateSettings } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current =
    THEME_OPTIONS.find((t) => t.id === settings.theme) ?? THEME_OPTIONS[0];

  const shortNames: Record<ThemeId, string> = {
    literary: "Literary",
    terminal: "Terminal",
    frutiger: "Aqua Lab",
    metro: "Metro",
  };

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Switch aesthetic theme"
        title={`Aesthetic: ${current.name}`}
        className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] px-2.5 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
          style={{ backgroundColor: current.swatches[2] }}
        />
        <span>{compactLabel ? shortNames[current.id] : current.name}</span>
        <ChevronDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 mt-1.5 w-60 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1.5 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
            Aesthetic Mode
          </div>
          {THEME_OPTIONS.map((theme) => {
            const selected = theme.id === settings.theme;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  void updateSettings({ theme: theme.id });
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-left transition-colors ${
                  selected
                    ? "bg-[var(--accent-soft)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 overflow-hidden rounded-[4px] border border-black/15">
                    <span
                      className="h-full w-1/2"
                      style={{ backgroundColor: theme.swatches[0] }}
                    />
                    <span
                      className="h-full w-1/2"
                      style={{ backgroundColor: theme.swatches[2] }}
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-semibold text-[var(--ink-primary)]">
                      {theme.name}
                    </div>
                    <div className="truncate text-[10.5px] text-[var(--ink-muted)]">
                      {theme.tagline}
                    </div>
                  </div>
                </div>
                {selected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
