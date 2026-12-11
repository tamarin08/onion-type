"use client";

import React from "react";
import type { OnionAlignmentId } from "@/lib/constants";

/**
 * Minimalist line-offset glyph depicting the translucent ghost line (dashed)
 * relative to the solid foreground active text line.
 */
export function GhostAlignIcon({
  alignment,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  alignment: OnionAlignmentId;
  className?: string;
}) {
  const ghostY =
    alignment === "full-over"
      ? 3
      : alignment === "small-over"
        ? 5.6
        : alignment === "small-under"
          ? 10.4
          : alignment === "full-under"
            ? 13
            : 8;

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ghost underlay line */}
      <line
        x1="1.5"
        y1={ghostY}
        x2="14.5"
        y2={ghostY}
        stroke="currentColor"
        strokeOpacity="0.48"
        strokeWidth={alignment === "perfect" ? "3.2" : "1.8"}
        strokeDasharray={alignment === "perfect" ? undefined : "2 1.6"}
        strokeLinecap="round"
      />
      {/* Active foreground line */}
      <line
        x1="2"
        y1="8"
        x2="14"
        y2="8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
