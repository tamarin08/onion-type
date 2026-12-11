"use client";

import React, { useEffect } from "react";
import {
  Keyboard,
  Monitor,
  Palette,
  Sliders,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import {
  ASPECT_RATIO_PRESETS,
  FONT_SIZE_OPTIONS,
  LINE_HEIGHT_OPTIONS,
  ONION_ALIGNMENT_OPTIONS,
  ONION_TINT_PRESETS,
  THEME_OPTIONS,
  computeOnionAlignmentOffsetPx,
  computeOnionOptics,
  getFontCssFamily,
  type OnionAlignmentId,
  type OnionTintId,
  type ThemeMeta,
} from "@/lib/constants";
import { useSettings } from "./SettingsContext";
import { FontPicker } from "./FontPicker";
import { GhostAlignIcon } from "./GhostAlignIcon";
import { AestheticPicker } from "./AestheticPicker";

interface SettingsDrawerProps {
  onApplyThemeFontsToCurrentDoc?: (
    activeFont: string,
    inactiveFont: string
  ) => void;
}

export function SettingsDrawer({
  onApplyThemeFontsToCurrentDoc,
}: SettingsDrawerProps) {
  const { settings, updateSettings, settingsOpen, setSettingsOpen, savingSettings } =
    useSettings();

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) return null;

  const optics = computeOnionOptics(settings.defaultOnionSoftness);
  const previewOffsetY = computeOnionAlignmentOffsetPx(
    settings.defaultOnionAlignment,
    15,
    1.78
  );
  const tintObj =
    ONION_TINT_PRESETS.find((t) => t.id === settings.defaultOnionTint) ??
    ONION_TINT_PRESETS[0];

  const selectedTheme = THEME_OPTIONS.find((theme) => theme.id === settings.theme) ?? THEME_OPTIONS[0];

  const handlePairThemeFonts = (theme: ThemeMeta) => {
    void updateSettings({
      theme: theme.id,
      defaultActiveFont: theme.suggestedActiveFont,
      defaultInactiveFont: theme.suggestedInactiveFont,
    });
    onApplyThemeFontsToCurrentDoc?.(
      theme.suggestedActiveFont,
      theme.suggestedInactiveFont
    );
  };

  return (
    <div
      className="absolute inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setSettingsOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Onion Type Settings"
    >
      <aside className="preferences-drawer flex h-full w-full max-w-[460px] flex-col border-l border-[var(--border-strong)] bg-[var(--chrome-elevated)] text-[var(--ink-primary)] shadow-2xl">
        {/* Drawer header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--chrome-bg)] px-5 py-3.5">
          <div>
            <h2
              className="drawer-title tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Studio Preferences
            </h2>
            <p className="text-[11.5px] text-[var(--ink-muted)]">
              {savingSettings
                ? "Syncing preferences…"
                : "Saved automatically to your workspace"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[var(--ink-muted)] transition-colors hover:border-[var(--border-hairline)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="onion-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* 1. Aesthetics */}
          <section>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
              <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Aesthetic Atmosphere</span>
            </div>
            <AestheticPicker value={settings.theme} onChange={(theme) => void updateSettings({ theme })} />
            <p className="mt-3 text-[12px] leading-relaxed text-[var(--ink-secondary)]">{selectedTheme.description}</p>
            <div className="mt-3 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
              <div className="flex gap-1.5" aria-hidden="true">{selectedTheme.swatches.map((color) => <span key={color} className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}</div>
              <button type="button" onClick={() => handlePairThemeFonts(selectedTheme)} className="studio-text-button"><Sparkles /><span>Apply matching fonts</span></button>
            </div>
          </section>

          {/* 2. PC Display Dimensions */}
          <section>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
              <Monitor className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Display Dimensions</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ASPECT_RATIO_PRESETS.map((preset) => {
                const selected = settings.aspectRatio === preset.id;
                const iconW = preset.ratio
                  ? Math.round(Math.min(34, 18 * preset.ratio))
                  : 32;
                const iconH = preset.ratio
                  ? Math.round(iconW / preset.ratio)
                  : 20;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      void updateSettings({ aspectRatio: preset.id })
                    }
                    className={`flex flex-col items-center justify-center rounded-[var(--radius-md)] border px-2 py-2.5 text-center transition-colors ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <span
                      className={`mb-1.5 inline-block rounded-[2px] border-[1.5px] ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--ink-muted)]/60"
                      }`}
                      style={{
                        width: `${iconW}px`,
                        height: `${iconH}px`,
                        borderStyle: preset.ratio === null ? "dashed" : "solid",
                      }}
                    />
                    <span className="text-[12.5px] font-semibold leading-tight text-[var(--ink-primary)]">
                      {preset.label}
                    </span>
                    <span className="mt-0.5 text-[10px] text-[var(--ink-muted)]">
                      {preset.resolution}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Default Typography */}
          <section>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
              <Type className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Default Manuscript Fonts</span>
            </div>
            <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12.5px] font-medium">Active Pane</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Foreground drafting ink
                  </div>
                </div>
                <FontPicker
                  value={settings.defaultActiveFont}
                  onChange={(font) =>
                    void updateSettings({ defaultActiveFont: font })
                  }
                  align="right"
                  widthClass="w-44"
                />
              </div>
              <div className="h-px bg-[var(--border-hairline)]" />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12.5px] font-medium">
                    Inactive (Ghost)
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Source &amp; onion overlay
                  </div>
                </div>
                <FontPicker
                  value={settings.defaultInactiveFont}
                  onChange={(font) =>
                    void updateSettings({ defaultInactiveFont: font })
                  }
                  align="right"
                  widthClass="w-44"
                />
              </div>
              <div className="h-px bg-[var(--border-hairline)]" />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[var(--ink-muted)]">
                    Base Size
                  </span>
                  <select
                    value={settings.defaultFontSize}
                    onChange={(e) =>
                      void updateSettings({
                        defaultFontSize: Number(e.target.value),
                      })
                    }
                    className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] px-2 text-[12.5px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                  >
                    {FONT_SIZE_OPTIONS.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz} px
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[var(--ink-muted)]">
                    Line Spacing
                  </span>
                  <select
                    value={settings.defaultLineHeight}
                    onChange={(e) =>
                      void updateSettings({
                        defaultLineHeight: Number(e.target.value),
                      })
                    }
                    className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-elevated)] px-2 text-[12.5px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent)]"
                  >
                    {LINE_HEIGHT_OPTIONS.map((lh) => (
                      <option key={lh.value} value={lh.value}>
                        {lh.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </section>

          {/* 4. Default Onion Skin Optics */}
          <section>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
              <Sliders className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Default Onion Skin Optics</span>
            </div>
            <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5">
              <div className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-hairline)]">
                <div className="border-r border-[var(--border-hairline)] bg-[var(--pane-inactive-sleep-bg)] p-3">
                  <span className="mb-3 block text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">Inactive · Reference</span>
                  <p data-testid="settings-reference-preview" className="text-[15px] leading-[1.78] text-[var(--ink-primary)]" style={{ fontFamily: getFontCssFamily(settings.defaultInactiveFont), opacity: 1, filter: "none" }}>Every draft leaves a little of itself behind.</p>
                </div>
                <div className="bg-[var(--pane-active-bg)] p-3">
                  <span className="mb-3 block text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">Active · Onion skin</span>
                  <div className="relative text-[15px] leading-[1.78]">
                    <p data-testid="settings-ghost-preview" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 select-none" style={{ fontFamily: getFontCssFamily(settings.defaultInactiveFont), color: tintObj.cssColor ?? "var(--onion-ghost-default)", opacity: optics.opacity, filter: optics.blurPx ? `blur(${optics.blurPx}px)` : "none", transform: `translateY(${previewOffsetY}px)` }}>Every draft leaves a little of itself behind.</p>
                    <p className="relative text-[var(--ink-primary)]" style={{ fontFamily: getFontCssFamily(settings.defaultActiveFont) }}>Every draft is a new place to begin.</p>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                  Default Ghost Text Alignment
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {ONION_ALIGNMENT_OPTIONS.map((opt) => {
                    const selected = settings.defaultOnionAlignment === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          void updateSettings({
                            defaultOnionAlignment: opt.id as OnionAlignmentId,
                          })
                        }
                        className={`flex flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border px-1 py-2 text-center text-[10px] leading-tight transition-colors ${
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--ink-primary)]"
                            : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <GhostAlignIcon
                          alignment={opt.id}
                          className={
                            selected
                              ? "h-3.5 w-3.5 text-[var(--accent)]"
                              : "h-3.5 w-3.5 text-[var(--ink-muted)]"
                          }
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium">Ghost Softness</span>
                  <span
                    className="tabular-nums text-[11.5px] text-[var(--ink-muted)]"
                    style={{ fontFamily: "var(--font-mono-ui)" }}
                  >
                    {settings.defaultOnionSoftness}% · {optics.clarityPct}% ink
                    {optics.blurPx > 0 ? ` · ${optics.blurPx}px` : ""}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  aria-label="Default onion skin softness"
                  value={settings.defaultOnionSoftness}
                  onChange={(e) =>
                    void updateSettings({
                      defaultOnionSoftness: Number(e.target.value),
                    })
                  }
                  className="onion-range w-full"
                />
                <div className="mt-1 flex justify-between text-[10px] text-[var(--ink-faint)]">
                  <span>Crisp trace</span>
                  <span>Balanced vellum</span>
                  <span>Whisper blur</span>
                </div>
                <p className="mt-2 text-[10.5px] text-[var(--ink-muted)]">Only the onion-skin overlay changes. Reference text stays sharp.</p>
              </div>

              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                  Default Ghost Tint
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ONION_TINT_PRESETS.map((tint) => {
                    const selected = settings.defaultOnionTint === tint.id;
                    return (
                      <button
                        key={tint.id}
                        type="button"
                        onClick={() =>
                          void updateSettings({
                            defaultOnionTint: tint.id as OnionTintId,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--ink-primary)]"
                            : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: tint.swatch }}
                        />
                        <span>{tint.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 5. Behavior toggles */}
          <section className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
            <ToggleRow
              label="Sync scroll across panes"
              hint="Keep Inactive reference aligned while scrolling Active page"
              checked={settings.defaultScrollSync}
              onChange={(v) => void updateSettings({ defaultScrollSync: v })}
            />
            <ToggleRow
              label="Paper tooth grain (Literary Chic)"
              hint="Delicate fine-press cotton texture overlay"
              checked={settings.paperGrain}
              onChange={(v) => void updateSettings({ paperGrain: v })}
            />
            <ToggleRow
              label="CRT scanlines (Digital Terminal)"
              hint="Subtle phosphor scanline glass finish"
              checked={settings.crtScanlines}
              onChange={(v) => void updateSettings({ crtScanlines: v })}
            />
            <ToggleRow
              label="Status bar word counts"
              hint="Show live word tallies and pass indicator"
              checked={settings.showWordCount}
              onChange={(v) => void updateSettings({ showWordCount: v })}
            />
            <ToggleRow
              label="Inactive pane lock label"
              hint="Show compact Asleep label beside the lock icon"
              checked={settings.showSleepHint}
              onChange={(v) => void updateSettings({ showSleepHint: v })}
            />
          </section>

          {/* 6. Keyboard shortcuts */}
          <section>
            <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
              <Keyboard className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Shortcuts &amp; Gestures</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[12px]">
              {[
                ["Wake Inactive pane", "Double-click pane"],
                ["Return Inactive to sleep", "Click outside / Esc"],
                ["Toggle onion skin visibility", "Alt + G"],
                ["Find & replace (Active pane)", "Ctrl / ⌘ + F"],
                ["Save manual pass snapshot", "Ctrl / ⌘ + S"],
                ["Bold / Italic / Underline", "⌘ B · ⌘ I · ⌘ U"],
                ["Strikethrough", "Ctrl / ⌘ + Shift + X"],
                ["Insert horizontal divider", "Type --- + Enter"],
              ].map(([action, key]) => (
                <div
                  key={action}
                  className="flex items-center justify-between gap-2 py-0.5"
                >
                  <span className="text-[var(--ink-secondary)]">{action}</span>
                  <kbd
                    className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--chrome-toolbar)] px-1.5 py-0.5 text-[10.5px] text-[var(--ink-primary)]"
                    style={{ fontFamily: "var(--font-mono-ui)" }}
                  >
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-2 py-2 text-left transition-colors hover:bg-[var(--surface-subtle)]"
    >
      <div className="min-w-0">
        <div className="text-[12.5px] font-medium text-[var(--ink-primary)]">
          {label}
        </div>
        <div className="text-[11px] text-[var(--ink-muted)]">{hint}</div>
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-[var(--accent)]" : "bg-[var(--border-strong)]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          }`}
        />
      </span>
    </button>
  );
}
