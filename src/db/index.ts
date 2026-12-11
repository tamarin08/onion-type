import { drizzle as drizzlePostgres, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzleEmbedded } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import { join } from "node:path";
import * as schema from "./schema";

// The web preview uses PostgreSQL. The installed desktop app uses the same
// PostgreSQL schema and Drizzle queries against an embedded local PGlite database.
// Both drivers implement the same PostgreSQL query builder used by this app.
const globals = globalThis as typeof globalThis & {
  __onionDatabase?: NodePgDatabase<typeof schema>;
  __onionPool?: Pool;
  __onionEmbedded?: PGlite;
};

function connect(): NodePgDatabase<typeof schema> {
  const desktopDataDir = process.env.ONION_DESKTOP_DATA_DIR;
  if (desktopDataDir) {
    const client = globals.__onionEmbedded ?? new PGlite(join(desktopDataDir, "database"));
    globals.__onionEmbedded = client;
    return drizzleEmbedded({ client, schema }) as unknown as NodePgDatabase<typeof schema>;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required outside the desktop app");
  const pool = globals.__onionPool ?? new Pool({ connectionString: databaseUrl });
  globals.__onionPool = pool;
  return drizzlePostgres(pool, { schema });
}

export const db = globals.__onionDatabase ?? connect();
globals.__onionDatabase = db;
