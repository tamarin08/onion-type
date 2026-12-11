import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Inter,
  Newsreader,
  EB_Garamond,
  Lora,
  Cormorant_Garamond,
  Libre_Baskerville,
  DM_Sans,
  Source_Sans_3,
  JetBrains_Mono,
  IBM_Plex_Mono,
  Courier_Prime,
} from "next/font/google";
import "./globals.css";
import { SettingsProvider } from "@/components/SettingsContext";
import { getOrInitSettings, serializeSettings } from "@/lib/db-helpers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});
const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});
const lora = Lora({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const libreBaskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-libre-baskerville",
  display: "swap",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-dm-sans",
  display: "swap",
});
const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-source-sans",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});
const courierPrime = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-courier-prime",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Onion Type — Recursive Writing Tool",
  description:
    "Write over what you almost meant. A quiet, tactile dual-pane recursive writing studio with untouchable onion-skin drafting layers.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  let initialSettings: ReturnType<typeof serializeSettings> = {
    id: 1,
    theme: "literary",
    aspectRatio: "16:10",
    defaultInactiveFont: "Newsreader",
    defaultActiveFont: "Newsreader",
    defaultFontSize: 18,
    defaultLineHeight: 1.78,
    defaultOnionSoftness: 54,
    defaultOnionTint: "theme",
    defaultOnionAlignment: "perfect",
    defaultScrollSync: true,
    paperGrain: true,
    crtScanlines: true,
    showWordCount: true,
    showSleepHint: true,
    autosaveDelayMs: 650,
    updatedAt: new Date().toISOString(),
  };

  try {
    const row = await getOrInitSettings();
    initialSettings = serializeSettings(row);
  } catch {
    // Allow build/boot gracefully if database is still warming up
  }

  const fontVars = [
    inter.variable,
    newsreader.variable,
    ebGaramond.variable,
    lora.variable,
    cormorant.variable,
    libreBaskerville.variable,
    dmSans.variable,
    sourceSans.variable,
    jetbrainsMono.variable,
    ibmPlexMono.variable,
    courierPrime.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      className={fontVars}
      data-theme={initialSettings.theme}
      suppressHydrationWarning
    >
      <body className="min-h-screen overflow-hidden antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--ink-primary)]">
        <SettingsProvider initialSettings={initialSettings}>
          {children}
        </SettingsProvider>
      </body>
    </html>
  );
}
