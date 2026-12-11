// Keep "frutiger" as Aqua Lab's stored ID to preserve existing preferences.
export type ThemeId = "literary" | "terminal" | "frutiger" | "metro";

export type AspectRatioId =
  | "fit"
  | "16:10"
  | "16:9"
  | "4:3"
  | "3:2"
  | "5:4"
  | "21:9";

export type OnionTintId =
  | "theme"
  | "sepia"
  | "slate"
  | "cobalt"
  | "phosphor"
  | "terracotta";

export type OnionAlignmentId =
  | "perfect"
  | "small-over"
  | "small-under"
  | "full-over"
  | "full-under";

export const ONION_ALIGNMENT_IDS = [
  "perfect",
  "small-over",
  "small-under",
  "full-over",
  "full-under",
] as const;

export interface OnionAlignmentOption {
  id: OnionAlignmentId;
  label: string;
  /** Fraction of a single computed line box (fontSize * lineHeight) to translate ghost text vertically. */
  lineFraction: number;
}

export const ONION_ALIGNMENT_OPTIONS: OnionAlignmentOption[] = [
  { id: "perfect", label: "Perfect", lineFraction: 0 },
  { id: "small-over", label: "Small Over", lineFraction: -0.22 },
  { id: "small-under", label: "Small Under", lineFraction: 0.22 },
  { id: "full-over", label: "Full Over", lineFraction: -0.5 },
  { id: "full-under", label: "Full Under", lineFraction: 0.5 },
];

export function normalizeOnionAlignment(value: unknown): OnionAlignmentId {
  if (
    value === "perfect" ||
    value === "small-over" ||
    value === "small-under" ||
    value === "full-over" ||
    value === "full-under"
  ) {
    return value;
  }
  return "perfect";
}

export function computeOnionAlignmentOffsetPx(
  alignment: string,
  fontSize: number,
  lineHeight: number
): number {
  const id = normalizeOnionAlignment(alignment);
  const preset =
    ONION_ALIGNMENT_OPTIONS.find((opt) => opt.id === id) ??
    ONION_ALIGNMENT_OPTIONS[0];
  if (preset.lineFraction === 0) return 0;
  return Math.round(fontSize * lineHeight * preset.lineFraction);
}

export interface FontOption {
  id: string;
  label: string;
  category: "Serif" | "Sans" | "Mono";
  cssFamily: string;
  note: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: "Newsreader",
    label: "Newsreader",
    category: "Serif",
    cssFamily: "var(--font-newsreader), Georgia, serif",
    note: "Editorial optical serif",
  },
  {
    id: "EB Garamond",
    label: "EB Garamond",
    category: "Serif",
    cssFamily: "var(--font-eb-garamond), Garamond, serif",
    note: "Classical book roman",
  },
  {
    id: "Lora",
    label: "Lora",
    category: "Serif",
    cssFamily: "var(--font-lora), Georgia, serif",
    note: "Brushed literary prose",
  },
  {
    id: "Cormorant Garamond",
    label: "Cormorant",
    category: "Serif",
    cssFamily: "var(--font-cormorant), Garamond, serif",
    note: "Poetic high-contrast",
  },
  {
    id: "Libre Baskerville",
    label: "Baskerville",
    category: "Serif",
    cssFamily: "var(--font-libre-baskerville), Georgia, serif",
    note: "Crisp presswork serif",
  },
  {
    id: "Inter",
    label: "Inter",
    category: "Sans",
    cssFamily: "var(--font-inter), system-ui, sans-serif",
    note: "Clean modernist sans",
  },
  {
    id: "DM Sans",
    label: "DM Sans",
    category: "Sans",
    cssFamily: "var(--font-dm-sans), system-ui, sans-serif",
    note: "Warm geometric sans",
  },
  {
    id: "Source Sans 3",
    label: "Source Sans",
    category: "Sans",
    cssFamily: "var(--font-source-sans), system-ui, sans-serif",
    note: "Legible humanist sans",
  },
  {
    id: "JetBrains Mono",
    label: "JetBrains Mono",
    category: "Mono",
    cssFamily: "var(--font-jetbrains-mono), monospace",
    note: "Precision terminal mono",
  },
  {
    id: "IBM Plex Mono",
    label: "IBM Plex Mono",
    category: "Mono",
    cssFamily: "var(--font-ibm-plex-mono), monospace",
    note: "Technical manuscript",
  },
  {
    id: "Courier Prime",
    label: "Courier Prime",
    category: "Mono",
    cssFamily: "var(--font-courier-prime), monospace",
    note: "Screenplay typewriter",
  },
];

export const FONT_NAMES = FONT_OPTIONS.map((f) => f.id);

export function getFontCssFamily(fontId: string): string {
  const found = FONT_OPTIONS.find((f) => f.id === fontId);
  return found ? found.cssFamily : FONT_OPTIONS[0].cssFamily;
}

export interface AspectRatioPreset {
  id: AspectRatioId;
  label: string;
  resolution: string;
  description: string;
  ratio: number | null;
}

export const ASPECT_RATIO_PRESETS: AspectRatioPreset[] = [
  {
    id: "16:10",
    label: "16:10",
    resolution: "1440×900",
    description: "Editorial widescreen",
    ratio: 16 / 10,
  },
  {
    id: "16:9",
    label: "16:9",
    resolution: "1920×1080",
    description: "Standard Full HD",
    ratio: 16 / 9,
  },
  {
    id: "4:3",
    label: "4:3",
    resolution: "1024×768",
    description: "Classic monograph",
    ratio: 4 / 3,
  },
  {
    id: "3:2",
    label: "3:2",
    resolution: "1440×960",
    description: "Notebook proportion",
    ratio: 3 / 2,
  },
  {
    id: "5:4",
    label: "5:4",
    resolution: "1280×1024",
    description: "Vintage square CRT",
    ratio: 5 / 4,
  },
  {
    id: "21:9",
    label: "21:9",
    resolution: "2560×1080",
    description: "Ultrawide dual desk",
    ratio: 21 / 9,
  },
  {
    id: "fit",
    label: "Fit",
    resolution: "Full Window",
    description: "Fill display edge-to-edge",
    ratio: null,
  },
];

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  tagline: string;
  description: string;
  image: string;
  swatches: [string, string, string, string];
  suggestedActiveFont: string;
  suggestedInactiveFont: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: "literary",
    name: "Literary Chic",
    tagline: "Paper, Ink & Quiet Intention",
    description:
      "Ivory paper, engraved details, bookish serifs, and warm oxblood ink. A considered writing room with a little letterpress soul.",
    image: "/images/theme-literary.png",
    swatches: ["#F4F0E7", "#FFFDF8", "#984631", "#302B25"],
    suggestedActiveFont: "Newsreader",
    suggestedInactiveFont: "EB Garamond",
  },
  {
    id: "terminal",
    name: "Digital Terminal",
    tagline: "A Clear Signal in the Dark",
    description:
      "Deep forest-black panels, measured monospace, phosphor-green details, and amber signals. Precise, low-light, and entirely focused.",
    image: "/images/theme-terminal.png",
    swatches: ["#0B130F", "#23372B", "#80E9AA", "#E6BF77"],
    suggestedActiveFont: "JetBrains Mono",
    suggestedInactiveFont: "IBM Plex Mono",
  },
  {
    id: "frutiger",
    name: "Aqua Lab",
    tagline: "Room to Breathe, Light to Create",
    description:
      "Airy blue glass, translucent geometry, fresh green accents, and soft daylight. A calm, light-filled space to write.",
    image: "/images/theme-frutiger.png",
    swatches: ["#EDF6F9", "#FFFFFF", "#087DA9", "#69B97B"],
    suggestedActiveFont: "DM Sans",
    suggestedInactiveFont: "Source Sans 3",
  },
  {
    id: "metro",
    name: "Frutiger Metro",
    tagline: "Colour in Motion",
    description:
      "A vibrant 2000s vector collage of bold flat colour, looping flourishes, stars, circles, and an optimistic creative pulse.",
    image: "/images/metro-motif.svg",
    swatches: ["#FFFCF5", "#171629", "#E73992", "#8BCF25"],
    suggestedActiveFont: "DM Sans",
    suggestedInactiveFont: "Source Sans 3",
  },
];

export interface OnionTintPreset {
  id: OnionTintId;
  label: string;
  swatch: string;
  cssColor: string | null;
}

export const ONION_TINT_PRESETS: OnionTintPreset[] = [
  { id: "theme", label: "Theme", swatch: "var(--onion-ghost-default)", cssColor: null },
  { id: "sepia", label: "Sepia", swatch: "#8C7456", cssColor: "#8C7456" },
  { id: "slate", label: "Graphite", swatch: "#6B7280", cssColor: "#6B7280" },
  { id: "cobalt", label: "Blueprint", swatch: "#2C6BB3", cssColor: "#2C6BB3" },
  { id: "phosphor", label: "Phosphor", swatch: "#22C57B", cssColor: "#22C57B" },
  { id: "terracotta", label: "Sanguine", swatch: "#B55239", cssColor: "#B55239" },
];

export const LINE_HEIGHT_OPTIONS = [
  { value: 1.4, label: "1.4× Tight" },
  { value: 1.6, label: "1.6× Compact" },
  { value: 1.78, label: "1.78× Editorial" },
  { value: 1.95, label: "1.95× Airy" },
  { value: 2.2, label: "2.2× Double" },
];

export const FONT_SIZE_OPTIONS = [13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30];

export const HIGHLIGHT_SWATCHES = [
  { label: "Warm Parchment", color: "rgba(217, 167, 74, 0.28)" },
  { label: "Terracotta Blush", color: "rgba(182, 86, 54, 0.22)" },
  { label: "Sage Margin", color: "rgba(92, 158, 114, 0.24)" },
  { label: "Aqua Proof", color: "rgba(42, 157, 214, 0.24)" },
  { label: "Violet Query", color: "rgba(139, 98, 191, 0.22)" },
];

export const TYPOGRAPHIC_SYMBOLS = [
  { symbol: "—", name: "Em dash" },
  { symbol: "–", name: "En dash" },
  { symbol: "…", name: "Ellipsis" },
  { symbol: "⁂", name: "Asterism" },
  { symbol: "§", name: "Section" },
  { symbol: "¶", name: "Pilcrow" },
  { symbol: "†", name: "Dagger" },
  { symbol: "“", name: "Open quote" },
  { symbol: "”", name: "Close quote" },
  { symbol: "‘", name: "Single open" },
  { symbol: "’", name: "Apostrophe" },
  { symbol: "·", name: "Middle dot" },
];



/**
 * Computes optical CSS opacity and Gaussian blur for the untouchable onion skin layer.
 * Softness 0   = crisp dark-tinted translucent ghost (opacity 0.62, blur 0px)
 * Softness 54  = refined default tracing vellum (opacity 0.29, blur 0.5px)
 * Softness 100 = ethereal soft whisper (opacity 0.07, blur 2.3px)
 */
export function computeOnionOptics(softness: number): {
  opacity: number;
  blurPx: number;
  clarityPct: number;
} {
  const clamped = Math.max(0, Math.min(100, softness));
  const t = clamped / 100;
  // Slightly curved falloff for refined control across the middle band (30–80)
  const opacity = Number((0.62 * Math.pow(1 - t, 1.18) + 0.06 * t).toFixed(3));
  const blurRaw = clamped <= 22 ? 0 : ((clamped - 22) / 78) ** 1.45 * 2.35;
  const blurPx = Number(blurRaw.toFixed(2));
  const clarityPct = Math.round(opacity * 100);
  return { opacity, blurPx, clarityPct };
}
