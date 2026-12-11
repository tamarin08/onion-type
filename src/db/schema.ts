import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const documents = pgTable("documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull().default("Untitled"),
  subtitle: text("subtitle").notNull().default(""),
  inactiveContent: text("inactive_content").notNull().default(""),
  activeContent: text("active_content").notNull().default(""),
  inactiveFont: text("inactive_font").notNull().default("Newsreader"),
  activeFont: text("active_font").notNull().default("Newsreader"),
  fontSize: integer("font_size").notNull().default(18),
  lineHeight: real("line_height").notNull().default(1.78),
  onionSoftness: integer("onion_softness").notNull().default(54),
  onionTint: text("onion_tint").notNull().default("theme"),
  onionVisible: boolean("onion_visible").notNull().default(true),
  onionAlignment: text("onion_alignment").notNull().default("perfect"),
  scrollSync: boolean("scroll_sync").notNull().default(true),
  splitRatio: integer("split_ratio").notNull().default(50),
  passNumber: integer("pass_number").notNull().default(1),
  wordCountActive: integer("word_count_active").notNull().default(0),
  wordCountInactive: integer("word_count_inactive").notNull().default(0),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const documentSnapshots = pgTable("document_snapshots", {
  id: uuid("id").defaultRandom().primaryKey(),
  documentId: uuid("document_id")
    .notNull()
    .references(() => documents.id, { onDelete: "cascade" }),
  passNumber: integer("pass_number").notNull().default(1),
  label: text("label").notNull().default(""),
  inactiveContent: text("inactive_content").notNull().default(""),
  activeContent: text("active_content").notNull().default(""),
  wordCountActive: integer("word_count_active").notNull().default(0),
  wordCountInactive: integer("word_count_inactive").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const appSettings = pgTable("app_settings", {
  id: integer("id").primaryKey().default(1),
  theme: text("theme").notNull().default("literary"),
  aspectRatio: text("aspect_ratio").notNull().default("16:10"),
  defaultInactiveFont: text("default_inactive_font")
    .notNull()
    .default("Newsreader"),
  defaultActiveFont: text("default_active_font").notNull().default("Newsreader"),
  defaultFontSize: integer("default_font_size").notNull().default(18),
  defaultLineHeight: real("default_line_height").notNull().default(1.78),
  defaultOnionSoftness: integer("default_onion_softness").notNull().default(54),
  defaultOnionTint: text("default_onion_tint").notNull().default("theme"),
  defaultOnionAlignment: text("default_onion_alignment")
    .notNull()
    .default("perfect"),
  defaultScrollSync: boolean("default_scroll_sync").notNull().default(true),
  paperGrain: boolean("paper_grain").notNull().default(true),
  crtScanlines: boolean("crt_scanlines").notNull().default(true),
  showWordCount: boolean("show_word_count").notNull().default(true),
  showSleepHint: boolean("show_sleep_hint").notNull().default(true),
  autosaveDelayMs: integer("autosave_delay_ms").notNull().default(650),
  seedCompleted: boolean("seed_completed").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type DocumentRow = typeof documents.$inferSelect;
export type NewDocumentRow = typeof documents.$inferInsert;
export type DocumentSnapshotRow = typeof documentSnapshots.$inferSelect;
export type AppSettingsRow = typeof appSettings.$inferSelect;
