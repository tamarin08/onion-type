import React from "react";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { desc } from "drizzle-orm";
import {
  ensureSeeded,
  serializeDocument,
  type SerializedDocument,
} from "@/lib/db-helpers";
import { HomeView } from "@/components/HomeView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialDocuments: SerializedDocument[] = [];
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(documents)
      .orderBy(desc(documents.isPinned), desc(documents.updatedAt));
    initialDocuments = rows.map(serializeDocument);
  } catch (err) {
    console.error("Failed to fetch initial manuscripts:", err);
  }

  return <HomeView initialDocuments={initialDocuments} />;
}
