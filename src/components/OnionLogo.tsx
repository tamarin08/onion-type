"use client";

export function OnionLogo({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={`onion-logo ${className}`} aria-hidden="true">
      <g className="onion-mark-literary" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 13C19 13 10 24 12 38c2 12 11 19 20 23 9-4 18-11 20-23 2-14-7-25-20-25Z" strokeWidth="1.8" />
        <path d="M32 19c-10 0-16 8-15 18 1 10 8 17 15 21 7-4 14-11 15-21 1-10-5-18-15-18Z" strokeWidth="1.25" opacity=".65" />
        <path d="M32 25c-6 0-10 6-10 13s4 13 10 17c6-4 10-10 10-17S38 25 32 25Z" strokeWidth="1.1" opacity=".45" />
        <path d="M32 14V61M32 13c-1-4-4-7-8-10m8 10c0-4 3-6 7-8M18 61h28" strokeWidth="1.65" />
      </g>
      <g className="onion-mark-terminal" stroke="currentColor" strokeLinejoin="round">
        <path d="M32 7 53 19v26L32 58 11 45V19Z" strokeWidth="1.7" />
        <path d="m32 15 14 8v18L32 50l-14-9V23Z" opacity=".65" strokeWidth="1.3" />
        <path d="m32 24 7 4v9l-7 5-7-5v-9Z" opacity=".4" strokeWidth="1.2" />
        <path d="M32 2v5M32 58v5M4 32h7m42 0h7M32 7v51" strokeWidth="1" />
      </g>
      <g className="onion-mark-frutiger" stroke="currentColor" strokeLinecap="round">
        <path d="M32 13C18 13 9 27 13 40s19 20 19 20 15-7 19-20-5-27-19-27Z" fill="currentColor" fillOpacity=".1" strokeWidth="2" />
        <path d="M32 22c-10 0-15 10-12 19 2 7 12 13 12 13s10-6 12-13c3-9-2-19-12-19Z" strokeWidth="1.5" opacity=".6" />
        <path d="M32 13c0-7 5-10 13-10-1 8-5 11-13 10Z" fill="var(--detail-accent, currentColor)" fillOpacity=".8" stroke="none" />
        <path d="M31 13c0-5-3-7-7-9M32 22v32" strokeWidth="1.6" />
      </g>
      <g className="onion-mark-metro">
        <path d="M32 13C19 13 10 24 12 38c2 11 11 19 20 23 9-4 18-12 20-23 2-14-7-25-20-25Z" fill="#e73992" />
        <path d="M32 20c-9 0-15 8-14 18s7 15 14 19c7-4 13-10 14-19s-5-18-14-18Z" fill="#fffdf5" />
        <path d="M32 25c-6 0-10 6-10 13s4 12 10 16c6-4 10-9 10-16s-4-13-10-13Z" fill="#20b8d2" />
        <path d="M32 13C30 7 26 5 22 3m10 10c1-6 5-9 10-10" fill="none" stroke="#211b30" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="48" cy="14" r="4" fill="#a7d832" />
      </g>
    </svg>
  );
}
