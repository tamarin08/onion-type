import { db } from "@/db";
import {
  appSettings,
  documents,
  type AppSettingsRow,
  type DocumentRow,
  type DocumentSnapshotRow,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { SEED_MANUSCRIPTS } from "./seed-data";
import { countWords } from "./sanitize";
import {
  normalizeOnionAlignment,
  type OnionAlignmentId,
} from "./constants";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string): boolean {
  return UUID_RE.test(id);
}

export async function getOrInitSettings(): Promise<AppSettingsRow> {
  const existing = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const inserted = await db
    .insert(appSettings)
    .values({ id: 1 })
    .onConflictDoNothing()
    .returning();

  if (inserted[0]) {
    return inserted[0];
  }

  const refetched = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);

  return refetched[0];
}

/**
 * Seeds the single Tutorial demo manuscript once on initial startup.
 * Respects subsequent deletion by checking `seedCompleted` on app_settings.
 */
export async function ensureSeeded(): Promise<AppSettingsRow> {
  const settings = await getOrInitSettings();
  if (settings.seedCompleted) {
    return settings;
  }

  const existingDocs = await db
    .select({ id: documents.id })
    .from(documents)
    .limit(1);
  if (existingDocs.length === 0) {
    const now = new Date();
    for (const item of SEED_MANUSCRIPTS) {
      await db.insert(documents).values({
        title: item.title,
        subtitle: item.subtitle,
        inactiveFont: item.inactiveFont,
        activeFont: item.activeFont,
        fontSize: item.fontSize,
        lineHeight: item.lineHeight,
        onionSoftness: item.onionSoftness,
        onionTint: item.onionTint,
        onionVisible: true,
        onionAlignment: item.onionAlignment,
        scrollSync: true,
        splitRatio: 50,
        passNumber: item.passNumber,
        isPinned: item.isPinned,
        inactiveContent: item.inactiveContent,
        activeContent: item.activeContent,
        wordCountActive: countWords(item.activeContent),
        wordCountInactive: countWords(item.inactiveContent),
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  const [updated] = await db
    .update(appSettings)
    .set({ seedCompleted: true })
    .where(eq(appSettings.id, 1))
    .returning();

  return updated ?? settings;
}

export interface SerializedDocument {
  id: string;
  title: string;
  subtitle: string;
  inactiveContent: string;
  activeContent: string;
  inactiveFont: string;
  activeFont: string;
  fontSize: number;
  lineHeight: number;
  onionSoftness: number;
  onionTint: string;
  onionVisible: boolean;
  onionAlignment: OnionAlignmentId;
  scrollSync: boolean;
  splitRatio: number;
  passNumber: number;
  wordCountActive: number;
  wordCountInactive: number;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedSnapshot {
  id: string;
  documentId: string;
  passNumber: number;
  label: string;
  inactiveContent: string;
  activeContent: string;
  wordCountActive: number;
  wordCountInactive: number;
  createdAt: string;
}

export interface SerializedSettings {
  id: number;
  theme: "literary" | "terminal" | "frutiger" | "metro";
  aspectRatio: "fit" | "16:10" | "16:9" | "4:3" | "3:2" | "5:4" | "21:9";
  defaultInactiveFont: string;
  defaultActiveFont: string;
  defaultFontSize: number;
  defaultLineHeight: number;
  defaultOnionSoftness: number;
  defaultOnionTint: string;
  defaultOnionAlignment: OnionAlignmentId;
  defaultScrollSync: boolean;
  paperGrain: boolean;
  crtScanlines: boolean;
  showWordCount: boolean;
  showSleepHint: boolean;
  autosaveDelayMs: number;
  updatedAt: string;
}

export function serializeDocument(row: DocumentRow): SerializedDocument {
  return {
    ...row,
    onionAlignment: normalizeOnionAlignment(row.onionAlignment),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeSnapshot(row: DocumentSnapshotRow): SerializedSnapshot {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeSettings(row: AppSettingsRow): SerializedSettings {
  const validThemes = new Set(["literary", "terminal", "frutiger", "metro"]);
  const validRatios = new Set(["fit", "16:10", "16:9", "4:3", "3:2", "5:4", "21:9"]);
  return {
    id: row.id,
    theme: (validThemes.has(row.theme)
      ? row.theme
      : "literary") as SerializedSettings["theme"],
    aspectRatio: (validRatios.has(row.aspectRatio)
      ? row.aspectRatio
      : "16:10") as SerializedSettings["aspectRatio"],
    defaultInactiveFont: row.defaultInactiveFont,
    defaultActiveFont: row.defaultActiveFont,
    defaultFontSize: row.defaultFontSize,
    defaultLineHeight: row.defaultLineHeight,
    defaultOnionSoftness: row.defaultOnionSoftness,
    defaultOnionTint: row.defaultOnionTint,
    defaultOnionAlignment: normalizeOnionAlignment(row.defaultOnionAlignment),
    defaultScrollSync: row.defaultScrollSync,
    paperGrain: row.paperGrain,
    crtScanlines: row.crtScanlines,
    showWordCount: row.showWordCount,
    showSleepHint: row.showSleepHint,
    autosaveDelayMs: row.autosaveDelayMs,
    updatedAt: row.updatedAt.toISOString(),
  };
}
