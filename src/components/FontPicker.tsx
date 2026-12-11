"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { FONT_OPTIONS, getFontCssFamily } from "@/lib/constants";

interface FontPickerProps {
  value: string;
  onChange: (fontId: string) => void;
  prefix?: string;
  title?: string;
  compact?: boolean;
  align?: "left" | "right";
  widthClass?: string;
  stopMouseDown?: boolean;
}

const CATEGORIES: Array<"Serif" | "Sans" | "Mono"> = ["Serif", "Sans", "Mono"];

export function FontPicker({
  value,
  onChange,
  prefix,
  title,
  compact = false,
  align = "left",
  widthClass = "w-36",
  stopMouseDown = false,
}: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const activeFont =
    FONT_OPTIONS.find((f) => f.id === value) ?? FONT_OPTIONS[0];

  return (
    <div ref={containerRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        title={title ?? `Select font (${activeFont.label})`}
        onMouseDown={stopMouseDown ? (e) => e.preventDefault() : undefined}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`inline-flex items-center justify-between gap-1.5 border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] ${
          compact
            ? "h-7 rounded-[var(--radius-sm)] px-2 text-xs"
            : "h-9 rounded-[var(--radius-md)] px-2.5 text-[13px]"
        } ${widthClass}`}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {prefix && (
            <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              {prefix}
            </span>
          )}
          <span
            className="truncate"
            style={{ fontFamily: getFontCssFamily(activeFont.id) }}
          >
            {activeFont.label}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div
          role="listbox"
          className={`onion-scroll absolute top-full z-50 mt-1.5 max-h-80 w-60 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-popover)] p-1.5 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {CATEGORIES.map((category) => (
            <div key={category} className="mb-1.5 last:mb-0">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                {category}
              </div>
              {FONT_OPTIONS.filter((f) => f.category === category).map(
                (font) => {
                  const selected = font.id === value;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseDown={
                        stopMouseDown ? (e) => e.preventDefault() : undefined
                      }
                      onClick={() => {
                        onChange(font.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left transition-colors ${
                        selected
                          ? "bg-[var(--accent-soft)] text-[var(--ink-primary)]"
                          : "text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className="truncate text-[14px] leading-snug"
                          style={{ fontFamily: font.cssFamily }}
                        >
                          {font.label}
                        </div>
                        <div className="truncate text-[10.5px] text-[var(--ink-muted)]">
                          {font.note}
                        </div>
                      </div>
                      {selected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      )}
                    </button>
                  );
                }
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
