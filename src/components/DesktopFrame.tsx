"use client";

import React, { useEffect, useRef, useState } from "react";
import { ASPECT_RATIO_PRESETS } from "@/lib/constants";
import { useFullscreen } from "./FullscreenControl";
import { useSettings } from "./SettingsContext";

export function DesktopFrame({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const { fullscreen } = useFullscreen();
  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{
    width: number;
    height: number;
    isFit: boolean;
  }>({ width: 0, height: 0, isFit: true });

  const preset =
    ASPECT_RATIO_PRESETS.find((p) => p.id === settings.aspectRatio) ??
    ASPECT_RATIO_PRESETS[0];

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const compute = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (fullscreen || vw < 820 || vh < 520 || preset.ratio === null) {
        setBox({ width: vw, height: vh, isFit: true });
        return;
      }

      const padX = vw >= 1400 ? 28 : 16;
      const padY = vh >= 840 ? 26 : 16;
      const availW = Math.max(320, vw - padX * 2);
      const availH = Math.max(320, vh - padY * 2);
      const availRatio = availW / availH;

      let w: number;
      let h: number;
      if (availRatio > preset.ratio) {
        h = availH;
        w = Math.round(h * preset.ratio);
      } else {
        w = availW;
        h = Math.round(w / preset.ratio);
      }

      setBox({ width: w, height: h, isFit: false });
    };

    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [preset.ratio, fullscreen]);

  const textureClass =
    settings.theme === "literary" && settings.paperGrain
      ? "onion-paper-grain"
      : settings.theme === "terminal" && settings.crtScanlines
        ? "onion-crt-scanlines"
        : "";

  const frameStyle: React.CSSProperties =
    box.width > 0 && !box.isFit
      ? { width: `${box.width}px`, height: `${box.height}px` }
      : { width: "100%", height: "100%" };

  return (
    <div
      ref={stageRef}
      data-fullscreen={fullscreen}
      className="onion-desktop-stage relative flex h-dvh w-screen items-center justify-center overflow-hidden"
    >
      {/* Soft glass ribbons belong to the original Aqua Lab atmosphere. */}
      {settings.theme === "frutiger" && !box.isFit && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full"
          >
            <path
              d="M-80 760 C 260 540, 620 880, 1520 420 L 1520 960 L -80 960 Z"
              fill="#7fd0f7"
              fillOpacity="0.45"
            />
            <path
              d="M-120 860 C 380 650, 860 940, 1540 600 L 1540 960 L -120 960 Z"
              fill="#7fe05d"
              fillOpacity="0.34"
            />
            <circle cx="1260" cy="140" r="240" fill="#ffffff" fillOpacity="0.35" />
          </svg>
        </div>
      )}

      <div
        data-fit={box.isFit ? "true" : "false"}
        data-aspect-ratio={preset.id}
        style={frameStyle}
        className={`onion-window-chassis relative flex flex-col overflow-hidden ${textureClass}`}
      >
        {children}
      </div>
    </div>
  );
}
