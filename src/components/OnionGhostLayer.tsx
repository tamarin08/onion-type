"use client";

import { forwardRef, memo } from "react";
import { computeOnionAlignmentOffsetPx, computeOnionOptics, getFontCssFamily, ONION_TINT_PRESETS, type OnionAlignmentId } from "@/lib/constants";

interface GhostLayerProps {
  html: string;
  font: string;
  fontSize: number;
  lineHeight: number;
  softness: number;
  tint: string;
  visible: boolean;
  alignment: OnionAlignmentId;
}

/** All softness styling is scoped to this inert overlay. Neither editor is a descendant. */
export const OnionGhostLayer = memo(forwardRef<HTMLDivElement, GhostLayerProps>(function OnionGhostLayer({ html, font, fontSize, lineHeight, softness, tint, visible, alignment }, ref) {
  const optics = computeOnionOptics(softness);
  const offset = computeOnionAlignmentOffsetPx(alignment, fontSize, lineHeight);
  const color = ONION_TINT_PRESETS.find((preset) => preset.id === tint)?.cssColor ?? "var(--onion-ghost-default)";

  return (
    <div
      ref={ref}
      data-testid="onion-ghost-layer"
      data-alignment={alignment}
      data-softness={softness}
      aria-hidden="true"
      inert
      className="onion-prose onion-ghost-layer absolute inset-x-0 top-0 z-[1]"
      style={{
        fontFamily: getFontCssFamily(font),
        fontSize,
        lineHeight,
        color,
        opacity: visible ? optics.opacity : 0,
        filter: optics.blurPx > 0 ? `blur(${optics.blurPx}px)` : "none",
        transform: offset ? `translateY(${offset}px)` : "none",
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}));
