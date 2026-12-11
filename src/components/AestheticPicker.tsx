"use client";

import { Check } from "lucide-react";
import { THEME_OPTIONS, type ThemeId } from "@/lib/constants";
import { ThemeArt } from "./ThemeArt";

export function AestheticPicker({ value, onChange }: { value: ThemeId; onChange: (theme: ThemeId) => void }) {
  const details = { literary: "Paper & ink", terminal: "Phosphor & code", frutiger: "Glass & light", metro: "Colour & motion" };
  return (
    <div className="aesthetic-options" role="group" aria-label="Aesthetic options">
      {THEME_OPTIONS.map((theme, index) => (
        <button type="button" key={theme.id} className="aesthetic-choice" data-selected={value === theme.id} data-choice-theme={theme.id} aria-pressed={value === theme.id} aria-label={`Use ${theme.name}`} onClick={() => onChange(theme.id)}>
          <div className="aesthetic-swatch"><ThemeArt theme={theme.id} compact /><span className="aesthetic-radio">{value === theme.id && <Check size={10} strokeWidth={2.5} />}</span></div>
          <span className="aesthetic-name">{theme.name}</span>
          <span className="aesthetic-detail">{details[theme.id]}</span>
          <span className="aesthetic-index">0{index + 1}</span>
        </button>
      ))}
    </div>
  );
}
