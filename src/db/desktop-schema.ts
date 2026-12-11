import { sql } from "drizzle-orm";
import { db } from "./index";

/** First-run, idempotent schema setup for the self-contained desktop database. */
export async function initializeDesktopDatabase() {
  if (!process.env.ONION_DESKTOP_DATA_DIR) return;

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title text NOT NULL DEFAULT 'Untitled',
      subtitle text NOT NULL DEFAULT '',
      inactive_content text NOT NULL DEFAULT '',
      active_content text NOT NULL DEFAULT '',
      inactive_font text NOT NULL DEFAULT 'Newsreader',
      active_font text NOT NULL DEFAULT 'Newsreader',
      font_size integer NOT NULL DEFAULT 18,
      line_height real NOT NULL DEFAULT 1.78,
      onion_softness integer NOT NULL DEFAULT 54,
      onion_tint text NOT NULL DEFAULT 'theme',
      onion_visible boolean NOT NULL DEFAULT true,
      onion_alignment text NOT NULL DEFAULT 'perfect',
      scroll_sync boolean NOT NULL DEFAULT true,
      split_ratio integer NOT NULL DEFAULT 50,
      pass_number integer NOT NULL DEFAULT 1,
      word_count_active integer NOT NULL DEFAULT 0,
      word_count_inactive integer NOT NULL DEFAULT 0,
      is_pinned boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS document_snapshots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      pass_number integer NOT NULL DEFAULT 1,
      label text NOT NULL DEFAULT '',
      inactive_content text NOT NULL DEFAULT '',
      active_content text NOT NULL DEFAULT '',
      word_count_active integer NOT NULL DEFAULT 0,
      word_count_inactive integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS app_settings (
      id integer PRIMARY KEY DEFAULT 1,
      theme text NOT NULL DEFAULT 'literary',
      aspect_ratio text NOT NULL DEFAULT '16:10',
      default_inactive_font text NOT NULL DEFAULT 'Newsreader',
      default_active_font text NOT NULL DEFAULT 'Newsreader',
      default_font_size integer NOT NULL DEFAULT 18,
      default_line_height real NOT NULL DEFAULT 1.78,
      default_onion_softness integer NOT NULL DEFAULT 54,
      default_onion_tint text NOT NULL DEFAULT 'theme',
      default_onion_alignment text NOT NULL DEFAULT 'perfect',
      default_scroll_sync boolean NOT NULL DEFAULT true,
      paper_grain boolean NOT NULL DEFAULT true,
      crt_scanlines boolean NOT NULL DEFAULT true,
      show_word_count boolean NOT NULL DEFAULT true,
      show_sleep_hint boolean NOT NULL DEFAULT true,
      autosave_delay_ms integer NOT NULL DEFAULT 650,
      seed_completed boolean NOT NULL DEFAULT false,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}
