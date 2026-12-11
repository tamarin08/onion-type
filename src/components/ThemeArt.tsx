"use client";

import type { ThemeId } from "@/lib/constants";

/** Decorative, self-contained artwork: no filters are ever applied to document text. */
export function ThemeArt({ theme, compact = false }: { theme: ThemeId; compact?: boolean }) {
  if (theme === "metro") {
    return (
      <div className={`theme-art metro-art ${compact ? "theme-art-compact" : "theme-art-large"}`} data-art-theme="metro" aria-hidden="true">
        <svg viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice" className="metro-art-svg" xmlns="http://www.w3.org/2000/svg">
          <rect width="420" height="280" fill="#fffcf5" />
          <path d="M-44 238C46 142 95 308 205 171S352 55 470 90" fill="none" stroke="#e73992" strokeWidth="34" />
          <path d="M-45 268C49 171 103 340 218 203S360 92 470 125" fill="none" stroke="#a7d832" strokeWidth="15" />
          <circle cx="300" cy="129" r="73" fill="#20b8d2" /><circle cx="300" cy="129" r="47" fill="#fffcf5" /><circle cx="300" cy="129" r="32" fill="#ec4193" />
          <circle cx="361" cy="57" r="22" fill="#f2b92f" />
          <path d="M69 33 76 57 100 64 76 71 69 95 62 71 38 64 62 57Z" fill="#211b30" />
          <path d="M221 33c19 21 19 42 2 61m-2-61c-13 24-7 46 2 61" fill="none" stroke="#211b30" strokeWidth="6" strokeLinecap="round" />
          <path d="M336 222c-12-19-9-36 6-50m-6 50c22-4 35-16 39-36" fill="none" stroke="#211b30" strokeWidth="6" strokeLinecap="round" />
          <g fill="#211b30"><circle cx="346" cy="224" r="4"/><circle cx="360" cy="224" r="4"/><circle cx="374" cy="224" r="4"/><circle cx="346" cy="238" r="4"/><circle cx="360" cy="238" r="4"/><circle cx="374" cy="238" r="4"/></g>
          <text x="47" y="169" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="65" letterSpacing="-6" fill="#211b30">Aa</text>
        </svg>
        {!compact && <div className="metro-art-label"><span>GOOD WORDS / GOOD ENERGY</span><span>✳</span></div>}
      </div>
    );
  }
  return (
    <div className={`theme-art ${compact ? "theme-art-compact" : "theme-art-large"}`} data-art-theme={theme} aria-hidden="true">
      <div className="art-grid" />
      <div className="art-orbit art-orbit-one" />
      <div className="art-orbit art-orbit-two" />
      <div className="art-light" />
      <div className="art-sheet art-sheet-back"><span className="sheet-number">01</span><div className="sheet-lines"><i /><i /><i /><i /></div></div>
      <div className="art-sheet art-sheet-middle"><span className="sheet-number">02</span><span className="sheet-glyph">Aa</span><div className="sheet-lines"><i /><i /><i /></div></div>
      <div className="art-sheet art-sheet-front">
        <div className="sheet-topline"><span /><span /><span /></div>
        <span className="sheet-eyebrow">{theme === "terminal" ? "ACTIVE_BUFFER" : "THE NEXT LAYER"}</span>
        <span className="sheet-glyph">{theme === "terminal" ? ">_" : "Aa"}</span>
        <div className="sheet-lines"><i /><i /><i /></div>
        <div className="sheet-signature">{theme === "literary" ? "a work in progress" : theme === "terminal" ? "write. revise. repeat." : "room to imagine"}</div>
      </div>
      <span className="art-register art-register-tl">+</span><span className="art-register art-register-br">+</span>
      {!compact && <div className="art-caption"><span>{theme === "literary" ? "FIG. 01 — A STUDY IN LAYERS" : theme === "terminal" ? "REF → GHOST → DRAFT" : "A CLEARER POINT OF VIEW"}</span><span>↗</span></div>}
    </div>
  );
}
