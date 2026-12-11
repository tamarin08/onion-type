import React from "react";
import Link from "next/link";
import { DesktopFrame } from "@/components/DesktopFrame";
import { OnionLogo } from "@/components/OnionLogo";

export default function EditorNotFound() {
  return (
    <DesktopFrame>
      <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
        <OnionLogo size={38} className="mb-4 text-[var(--ink-primary)] opacity-75" />
        <h1
          className="text-[24px] font-medium text-[var(--ink-primary)]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Manuscript not found
        </h1>
        <p className="mt-2 max-w-sm text-[13px] text-[var(--ink-muted)]">
          This sheet may have been removed or renamed. Return to the Home Menu
          to open another draft or start fresh.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
        >
          Return to Home Menu
        </Link>
      </div>
    </DesktopFrame>
  );
}
